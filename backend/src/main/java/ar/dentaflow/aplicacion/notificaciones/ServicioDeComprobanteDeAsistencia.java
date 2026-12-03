package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.aplicacion.configuracion.ParametrosDelConsultorio;
import ar.dentaflow.aplicacion.turnos.ServicioDeTurnos;
import ar.dentaflow.aplicacion.turnos.TurnoConfirmadoPorPacienteEvent;
import ar.dentaflow.dominio.comun.RecursoNoEncontradoException;
import ar.dentaflow.dominio.notificaciones.EnviadorDeEmail;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import ar.dentaflow.dominio.pacientes.Paciente;
import ar.dentaflow.dominio.pacientes.PacienteRepositorio;
import ar.dentaflow.dominio.recursos.Prestacion;
import ar.dentaflow.dominio.recursos.PrestacionRepositorio;
import ar.dentaflow.dominio.recursos.Profesional;
import ar.dentaflow.dominio.recursos.ProfesionalRepositorio;
import ar.dentaflow.dominio.turnos.Turno;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Manda el comprobante cuando el paciente confirma su asistencia (C-30, design D8). Corre después del commit y en
 * {@link EjecutorDeEmails}: una falla del proveedor no revierte la confirmación y deja en el log solo el id del turno.
 * El evento sale una sola vez por turno, al cambiar de estado, así que repetir la confirmación no duplica el correo.
 */
@Service
public class ServicioDeComprobanteDeAsistencia {

    private static final Logger LOG = LoggerFactory.getLogger(ServicioDeComprobanteDeAsistencia.class);

    private final ServicioDeTurnos turnos;
    private final PacienteRepositorio pacientes;
    private final PrestacionRepositorio prestaciones;
    private final ProfesionalRepositorio profesionales;
    private final ParametrosDelConsultorio parametros;
    private final EnlacesDeTurno enlaces;
    private final PlantillaConfirmacionDeAsistencia plantilla;
    private final EnviadorDeEmail enviador;
    private final EjecutorDeEmails ejecutor;
    private final TransactionTemplate transaccion;

    public ServicioDeComprobanteDeAsistencia(ServicioDeTurnos turnos, PacienteRepositorio pacientes,
            PrestacionRepositorio prestaciones, ProfesionalRepositorio profesionales,
            ParametrosDelConsultorio parametros, EnlacesDeTurno enlaces, PlantillaConfirmacionDeAsistencia plantilla,
            EnviadorDeEmail enviador, EjecutorDeEmails ejecutor, TransactionTemplate transaccion) {
        this.turnos = turnos;
        this.pacientes = pacientes;
        this.prestaciones = prestaciones;
        this.profesionales = profesionales;
        this.parametros = parametros;
        this.enlaces = enlaces;
        this.plantilla = plantilla;
        this.enviador = enviador;
        this.ejecutor = ejecutor;
        this.transaccion = transaccion;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void alConfirmar(TurnoConfirmadoPorPacienteEvent evento) {
        try {
            ejecutor.ejecutar(() -> enviar(evento.turnoId()));
        } catch (RuntimeException e) {
            registrarFalla(evento.turnoId());
        }
    }

    private void enviar(long turnoId) {
        try {
            Optional<MensajeEmail> mensaje = transaccion.execute(estado -> armar(turnoId));
            mensaje.ifPresent(enviador::enviar);
        } catch (RuntimeException e) {
            registrarFalla(turnoId);
        }
    }

    /** Vacío si el paciente no puede recibir correos (anonimizado, C-15). */
    private Optional<MensajeEmail> armar(long turnoId) {
        Turno turno = turnos.buscarPorId(turnoId)
                .orElseThrow(() -> new RecursoNoEncontradoException("El turno no existe"));
        Paciente paciente = pacientes.buscarPorId(turno.getPacienteId())
                .orElseThrow(() -> new RecursoNoEncontradoException("El paciente del turno no existe"));
        if (!paciente.puedeRecibirEmails()) {
            return Optional.empty();
        }
        Prestacion prestacion = prestaciones.buscarPorId(turno.getPrestacionId())
                .orElseThrow(() -> new RecursoNoEncontradoException("La prestación del turno no existe"));
        Profesional profesional = profesionales.buscarPorId(turno.getProfesionalId())
                .orElseThrow(() -> new RecursoNoEncontradoException("El profesional del turno no existe"));
        return Optional.of(plantilla.armar(new DatosDelEmail(paciente.getEmail(), paciente.getNombre(),
                turno.getInicio(), prestacion.getNombre(), NombresParaElPaciente.de(profesional),
                enlaces.todos(turno)), parametros.anticipacionMinima()));
    }

    /** Solo el id del turno: ni el paciente, ni el token, ni el texto de error del proveedor (Ley 25.326). */
    private static void registrarFalla(long turnoId) {
        LOG.warn("turno={}: no se pudo enviar el comprobante de asistencia", turnoId);
    }
}
