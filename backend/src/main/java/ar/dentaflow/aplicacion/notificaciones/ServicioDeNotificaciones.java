package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.dominio.comun.RecursoNoEncontradoException;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import ar.dentaflow.dominio.notificaciones.Notificacion;
import ar.dentaflow.dominio.notificaciones.NotificacionRepositorio;
import ar.dentaflow.dominio.notificaciones.PoliticaDeReintento;
import ar.dentaflow.dominio.notificaciones.TipoNotificacion;
import ar.dentaflow.dominio.pacientes.Paciente;
import ar.dentaflow.dominio.pacientes.PacienteRepositorio;
import ar.dentaflow.aplicacion.turnos.ServicioDeTurnos;
import ar.dentaflow.dominio.turnos.Turno;
import java.time.Clock;
import java.util.Optional;
import java.util.concurrent.RejectedExecutionException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Envía el email de confirmación de reserva y registra el resultado (spec notificaciones-email, design D5).
 *
 * <p><b>Contrato con C-16:</b> llamar a {@link #enviarConfirmacion} cuando la reserva ya está confirmada. Si se
 * llama dentro de una transacción, el envío se posterga hasta su commit (y no ocurre si se revierte). Vuelve
 * enseguida: el envío corre en {@link EjecutorDeEmails}, nunca en el hilo de la request ni dentro de una
 * transacción, y una falla de envío no toca el turno.
 *
 * <p>Pasos: (1) transacción corta que registra la notificación {@code en_curso}, u {@code omitida} si el paciente
 * está anonimizado (C-15); si ya existía, no hace nada; (2) hasta {@value PoliticaDeReintento#INTENTOS_MAXIMOS}
 * intentos fuera de transacción; (3) transacción corta con el resultado. Si el proceso se cae entre (1) y (3), la
 * notificación queda {@code en_curso} y la retoma C-18. Los logs llevan solo ids, estado, intentos y motivo.
 */
@Service
public class ServicioDeNotificaciones {

    private static final Logger LOG = LoggerFactory.getLogger(ServicioDeNotificaciones.class);
    private static final TipoNotificacion TIPO = TipoNotificacion.CONFIRMACION;

    private final NotificacionRepositorio notificaciones;
    private final ServicioDeTurnos turnos;
    private final PacienteRepositorio pacientes;
    private final LectorDeDatosDelEmail lector;
    private final EntregaConReintentos entrega;
    private final PlantillaConfirmacionReserva plantilla;
    private final EjecutorDeEmails ejecutor;
    private final TransactionTemplate transaccion;
    private final Clock reloj;

    public ServicioDeNotificaciones(NotificacionRepositorio notificaciones, ServicioDeTurnos turnos,
            PacienteRepositorio pacientes, LectorDeDatosDelEmail lector,
            EntregaConReintentos entrega, PlantillaConfirmacionReserva plantilla,
            EjecutorDeEmails ejecutor, TransactionTemplate transaccion, Clock reloj) {
        this.notificaciones = notificaciones;
        this.turnos = turnos;
        this.pacientes = pacientes;
        this.lector = lector;
        this.entrega = entrega;
        this.plantilla = plantilla;
        this.ejecutor = ejecutor;
        this.transaccion = transaccion;
        this.reloj = reloj;
    }

    /** Pide el email de confirmación del turno. Idempotente: un turno recibe una sola confirmación. */
    public void enviarConfirmacion(long turnoId) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    programar(turnoId);
                }
            });
            return;
        }
        programar(turnoId);
    }

    private void programar(long turnoId) {
        try {
            ejecutor.ejecutar(() -> enviarAhora(turnoId));
        } catch (RejectedExecutionException e) {
            LOG.warn("turno={} tipo={}: cola de envío llena, la confirmación no se registró", turnoId,
                    TIPO.codigo());
        }
    }

    private void enviarAhora(long turnoId) {
        try {
            preparar(turnoId).ifPresent(this::entregar);
        } catch (RuntimeException e) {
            LOG.error("turno={} tipo={}: error inesperado al enviar ({})", turnoId, TIPO.codigo(),
                    e.getClass().getSimpleName());
        }
    }

    private record Preparado(Notificacion notificacion, MensajeEmail mensaje) {
    }

    private Optional<Preparado> preparar(long turnoId) {
        try {
            return Optional.ofNullable(transaccion.execute(estado -> registrar(turnoId)));
        } catch (DataIntegrityViolationException e) {
            LOG.info("turno={} tipo={}: ya registrada por otra ejecución", turnoId, TIPO.codigo());
            return Optional.empty();
        }
    }

    private Preparado registrar(long turnoId) {
        if (notificaciones.buscarPorTurnoYTipo(turnoId, TIPO).isPresent()) {
            return null;
        }
        Turno turno = turnos.buscarPorId(turnoId)
                .orElseThrow(() -> new RecursoNoEncontradoException("El turno no existe"));
        Paciente paciente = pacientes.buscarPorId(turno.getPacienteId())
                .orElseThrow(() -> new RecursoNoEncontradoException("El paciente del turno no existe"));
        Notificacion notificacion = Notificacion.nueva(turnoId, TIPO, reloj.instant());
        if (!paciente.puedeRecibirEmails()) {
            notificacion.omitir(reloj.instant());
            registrarEnLog(notificaciones.guardar(notificacion));
            return null;
        }
        Notificacion guardada = notificaciones.guardar(notificacion);
        MensajeEmail mensaje = plantilla.armar(lector.delTurno(turno, paciente));
        return new Preparado(guardada, mensaje);
    }

    private void entregar(Preparado preparado) {
        Notificacion notificacion = preparado.notificacion();
        entrega.entregar(preparado.mensaje(), () -> notificacion.registrarIntento(reloj.instant())).ifPresentOrElse(
                motivo -> notificacion.marcarFallida(motivo, reloj.instant()),
                () -> notificacion.marcarEnviada(reloj.instant()));
        registrarEnLog(transaccion.execute(estado -> notificaciones.guardar(notificacion)));
    }

    private static void registrarEnLog(Notificacion n) {
        if (n.getMotivoFallo() != null) {
            LOG.warn("notificacion={} turno={} tipo={} estado={} intentos={} motivo={}", n.getId(), n.getTurnoId(),
                    n.getTipo().codigo(), n.getEstado().codigo(), n.getIntentos(), n.getMotivoFallo().codigo());
        } else {
            LOG.info("notificacion={} turno={} tipo={} estado={} intentos={}", n.getId(), n.getTurnoId(),
                    n.getTipo().codigo(), n.getEstado().codigo(), n.getIntentos());
        }
    }
}
