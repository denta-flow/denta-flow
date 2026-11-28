package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.aplicacion.configuracion.ParametrosDelConsultorio;
import ar.dentaflow.aplicacion.turnos.ServicioDeTurnos;
import ar.dentaflow.dominio.notificaciones.CandidatoARecordatorio;
import ar.dentaflow.dominio.notificaciones.EnviadorDeEmail;
import ar.dentaflow.dominio.notificaciones.EstadoNotificacion;
import ar.dentaflow.dominio.notificaciones.FallaDeEnvio;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import ar.dentaflow.dominio.notificaciones.MotivoFallo;
import ar.dentaflow.dominio.notificaciones.Notificacion;
import ar.dentaflow.dominio.notificaciones.NotificacionRepositorio;
import ar.dentaflow.dominio.notificaciones.PoliticaDeRecordatorio;
import ar.dentaflow.dominio.notificaciones.ResumenDeEjecucion;
import ar.dentaflow.dominio.notificaciones.TipoNotificacion;
import ar.dentaflow.dominio.pacientes.Paciente;
import ar.dentaflow.dominio.pacientes.PacienteRepositorio;
import ar.dentaflow.dominio.recursos.Prestacion;
import ar.dentaflow.dominio.recursos.PrestacionRepositorio;
import ar.dentaflow.dominio.recursos.Profesional;
import ar.dentaflow.dominio.recursos.ProfesionalRepositorio;
import ar.dentaflow.dominio.turnos.EstadoTurno;
import ar.dentaflow.dominio.turnos.Turno;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Envía el recordatorio por email de los turnos pendientes que empiezan dentro de la antelación configurada (C-18,
 * spec recordatorios-turnos, design D4 y D6). La disparan el cron externo ({@code POST /api/tareas/recordatorios})
 * y, en desarrollo, el programador local. Es idempotente: se puede ejecutar varias veces, incluso a la vez.
 *
 * <p>Por cada turno: (1) transacción corta que <b>reclama</b> el recordatorio: lo crea {@code en_curso} (la clave
 * única {@code (turno_id, tipo)} frena a otra ejecución) o bloquea el existente, comprueba que siga como se leyó y
 * lo reabre; si el turno ya no está pendiente o el paciente no recibe emails, lo deja {@code omitida} o no lo toca;
 * (2) un intento de envío fuera de transacción; (3) transacción corta con el resultado. Un fallo de un turno no corta
 * los demás. Los logs llevan solo ids, intentos y motivo.
 */
@Service
public class EnviarRecordatorios {

    private static final Logger LOG = LoggerFactory.getLogger(EnviarRecordatorios.class);
    private static final TipoNotificacion TIPO = TipoNotificacion.RECORDATORIO;

    private final NotificacionRepositorio notificaciones;
    private final ServicioDeTurnos turnos;
    private final PacienteRepositorio pacientes;
    private final PrestacionRepositorio prestaciones;
    private final ProfesionalRepositorio profesionales;
    private final ParametrosDelConsultorio parametros;
    private final EnviadorDeEmail enviador;
    private final EnlacesDeTurno enlaces;
    private final PlantillaRecordatorio plantilla;
    private final TransactionTemplate transaccion;
    private final Clock reloj;
    private final PoliticaDeRecordatorio politica = new PoliticaDeRecordatorio();

    public EnviarRecordatorios(NotificacionRepositorio notificaciones, ServicioDeTurnos turnos,
            PacienteRepositorio pacientes, PrestacionRepositorio prestaciones, ProfesionalRepositorio profesionales,
            ParametrosDelConsultorio parametros, EnviadorDeEmail enviador, EnlacesDeTurno enlaces,
            PlantillaRecordatorio plantilla, TransactionTemplate transaccion, Clock reloj) {
        this.notificaciones = notificaciones;
        this.turnos = turnos;
        this.pacientes = pacientes;
        this.prestaciones = prestaciones;
        this.profesionales = profesionales;
        this.parametros = parametros;
        this.enviador = enviador;
        this.enlaces = enlaces;
        this.plantilla = plantilla;
        this.transaccion = transaccion;
        this.reloj = reloj;
    }

    private enum Resultado { ENVIADO, FALLIDO, OMITIDO }

    private record Reclamo(Notificacion notificacion, MensajeEmail mensaje) {
    }

    /** Ejecuta una pasada completa y devuelve el resumen, sin datos personales. */
    public ResumenDeEjecucion ejecutar() {
        Instant ahora = reloj.instant();
        PoliticaDeRecordatorio.Ventana ventana = politica.ventana(ahora, parametros.antelacionRecordatorio());
        List<CandidatoARecordatorio> candidatos =
                notificaciones.candidatosARecordatorio(ventana.desde(), ventana.hasta());
        int seleccionados = 0;
        int enviados = 0;
        int fallidos = 0;
        int omitidos = 0;
        for (CandidatoARecordatorio candidato : candidatos) {
            if (!candidato.sinNotificacion() && !politica.puedeReintentar(candidato.estado(), candidato.intentos(),
                    candidato.motivo(), candidato.actualizadaEn(), ahora)) {
                continue;
            }
            seleccionados++;
            switch (procesar(candidato)) {
                case ENVIADO -> enviados++;
                case FALLIDO -> fallidos++;
                case OMITIDO -> omitidos++;
            }
        }
        ResumenDeEjecucion resumen = new ResumenDeEjecucion(seleccionados, enviados, fallidos, omitidos);
        LOG.info("recordatorios: seleccionados={} enviados={} fallidos={} omitidos={}", seleccionados, enviados,
                fallidos, omitidos);
        return resumen;
    }

    private Resultado procesar(CandidatoARecordatorio candidato) {
        Reclamo reclamo;
        try {
            reclamo = transaccion.execute(estado -> reclamar(candidato));
        } catch (DataIntegrityViolationException e) {
            LOG.info("recordatorio turno={}: lo tomó otra ejecución", candidato.turnoId());
            return Resultado.OMITIDO;
        } catch (RuntimeException e) {
            LOG.warn("recordatorio turno={}: no se pudo preparar ({})", candidato.turnoId(),
                    e.getClass().getSimpleName());
            return Resultado.FALLIDO;
        }
        if (reclamo == null) {
            return Resultado.OMITIDO;
        }
        MotivoFallo motivo = intentar(reclamo.mensaje());
        Notificacion notificacion = reclamo.notificacion();
        try {
            if (motivo == null) {
                notificacion.marcarEnviada(reloj.instant());
            } else {
                notificacion.marcarFallida(motivo, reloj.instant());
            }
            transaccion.execute(estado -> notificaciones.guardar(notificacion));
        } catch (RuntimeException e) {
            LOG.warn("recordatorio turno={}: no se pudo registrar el resultado ({}); queda en curso",
                    candidato.turnoId(), e.getClass().getSimpleName());
            return motivo == null ? Resultado.ENVIADO : Resultado.FALLIDO;
        }
        if (motivo != null) {
            LOG.warn("recordatorio turno={} fallido intento={} motivo={}", candidato.turnoId(),
                    notificacion.getIntentos(), motivo.codigo());
            return Resultado.FALLIDO;
        }
        return Resultado.ENVIADO;
    }

    /** Paso (1). {@code null} si no hay que enviar (otra ejecución lo tomó o el turno ya no corresponde). */
    private Reclamo reclamar(CandidatoARecordatorio candidato) {
        Instant ahora = reloj.instant();
        Turno turno = turnos.buscarPorId(candidato.turnoId()).orElse(null);
        Paciente paciente = turno == null ? null : pacientes.buscarPorId(turno.getPacienteId()).orElse(null);
        boolean corresponde = turno != null && turno.getEstado() == EstadoTurno.PENDIENTE && paciente != null
                && paciente.puedeRecibirEmails();
        Notificacion notificacion;
        if (candidato.sinNotificacion()) {
            notificacion = Notificacion.nueva(candidato.turnoId(), TIPO, ahora);
            if (!corresponde) {
                notificacion.omitir(ahora);
                notificaciones.guardar(notificacion);
                return null;
            }
            notificacion.registrarIntento(ahora);
        } else {
            notificacion = notificaciones.bloquearPorId(candidato.notificacionId()).orElse(null);
            if (notificacion == null || !sigueComoSeLeyo(notificacion, candidato) || !corresponde) {
                return null;
            }
            if (notificacion.getEstado() == EstadoNotificacion.FALLIDA) {
                notificacion.reabrirParaReintento(ahora);
            }
            notificacion.registrarIntento(ahora);
        }
        Notificacion reclamada = notificaciones.guardar(notificacion);
        return new Reclamo(reclamada, armar(turno, paciente));
    }

    private static boolean sigueComoSeLeyo(Notificacion notificacion, CandidatoARecordatorio candidato) {
        return notificacion.getEstado() == candidato.estado()
                && notificacion.getIntentos() == candidato.intentos()
                && Objects.equals(notificacion.getActualizadaEn(), candidato.actualizadaEn());
    }

    private MensajeEmail armar(Turno turno, Paciente paciente) {
        Prestacion prestacion = prestaciones.buscarPorId(turno.getPrestacionId())
                .orElseThrow(() -> new IllegalStateException("La prestación del turno no existe"));
        Profesional profesional = profesionales.buscarPorId(turno.getProfesionalId())
                .orElseThrow(() -> new IllegalStateException("El profesional del turno no existe"));
        return plantilla.armar(new DatosDelEmail(paciente.getEmail(), paciente.getNombre(), turno.getInicio(),
                prestacion.getNombre(), NombresParaElPaciente.de(profesional), enlaces.todos(turno)));
    }

    /** Paso (2): un intento. {@code null} si salió, o el motivo de la falla. */
    private MotivoFallo intentar(MensajeEmail mensaje) {
        try {
            enviador.enviar(mensaje);
            return null;
        } catch (FallaDeEnvio falla) {
            return falla.motivo();
        } catch (RuntimeException e) {
            return MotivoFallo.DESCONOCIDO;
        }
    }
}
