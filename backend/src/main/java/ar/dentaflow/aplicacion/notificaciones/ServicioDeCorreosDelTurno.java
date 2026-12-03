package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.aplicacion.turnos.ServicioDeTurnos;
import ar.dentaflow.aplicacion.turnos.TurnoCanceladoEvent;
import ar.dentaflow.aplicacion.turnos.TurnoConfirmadoPorPacienteEvent;
import ar.dentaflow.aplicacion.turnos.TurnoReprogramadoEvent;
import ar.dentaflow.dominio.comun.RecursoNoEncontradoException;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import ar.dentaflow.dominio.pacientes.Paciente;
import ar.dentaflow.dominio.pacientes.PacienteRepositorio;
import ar.dentaflow.dominio.turnos.Turno;
import java.util.Optional;
import java.util.function.BiFunction;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Manda al paciente un correo por cada confirmación de asistencia, reprogramación o cancelación de su turno (C-30,
 * design D8 y D10). Corre después del commit y en {@link EjecutorDeEmails}: una falla del proveedor no revierte el cambio
 * y deja en el log solo el id del turno. Los eventos salen una vez por cambio real, así que repetir el mismo pedido no
 * duplica el correo. La reserva la avisa {@link ServicioDeNotificaciones}.
 */
@Service
public class ServicioDeCorreosDelTurno {

    private static final Logger LOG = LoggerFactory.getLogger(ServicioDeCorreosDelTurno.class);

    private final ServicioDeTurnos turnos;
    private final PacienteRepositorio pacientes;
    private final LectorDeDatosDelEmail lector;
    private final PlantillaConfirmacionDeAsistencia plantillaConfirmacion;
    private final PlantillaReprogramacion plantillaReprogramacion;
    private final PlantillaCancelacion plantillaCancelacion;
    private final EntregaConReintentos entrega;
    private final EjecutorDeEmails ejecutor;
    private final TransactionTemplate transaccion;

    public ServicioDeCorreosDelTurno(ServicioDeTurnos turnos, PacienteRepositorio pacientes,
            LectorDeDatosDelEmail lector, PlantillaConfirmacionDeAsistencia plantillaConfirmacion,
            PlantillaReprogramacion plantillaReprogramacion, PlantillaCancelacion plantillaCancelacion,
            EntregaConReintentos entrega, EjecutorDeEmails ejecutor, TransactionTemplate transaccion) {
        this.turnos = turnos;
        this.pacientes = pacientes;
        this.lector = lector;
        this.plantillaConfirmacion = plantillaConfirmacion;
        this.plantillaReprogramacion = plantillaReprogramacion;
        this.plantillaCancelacion = plantillaCancelacion;
        this.entrega = entrega;
        this.ejecutor = ejecutor;
        this.transaccion = transaccion;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void alConfirmar(TurnoConfirmadoPorPacienteEvent evento) {
        programar(evento.turnoId(), "el comprobante de asistencia",
                (turno, paciente) -> plantillaConfirmacion.armar(lector.delTurno(turno, paciente)));
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void alReprogramar(TurnoReprogramadoEvent evento) {
        programar(evento.turnoId(), "el aviso de reprogramación",
                (turno, paciente) -> plantillaReprogramacion.armar(lector.delTurno(turno, paciente, evento.inicio(),
                        evento.fin(), evento.profesionalId()), evento.inicioAnterior(), evento.estado()));
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void alCancelar(TurnoCanceladoEvent evento) {
        programar(evento.turnoId(), "el aviso de cancelación",
                (turno, paciente) -> plantillaCancelacion.armar(lector.delTurno(turno, paciente)));
    }

    private void programar(long turnoId, String correo, BiFunction<Turno, Paciente, MensajeEmail> plantilla) {
        try {
            ejecutor.ejecutar(() -> enviar(turnoId, correo, plantilla));
        } catch (RuntimeException e) {
            registrarFalla(turnoId, correo);
        }
    }

    private void enviar(long turnoId, String correo, BiFunction<Turno, Paciente, MensajeEmail> plantilla) {
        try {
            Optional<MensajeEmail> mensaje = transaccion.execute(estado -> armar(turnoId, plantilla));
            if (mensaje.flatMap(m -> entrega.entregar(m, () -> { })).isPresent()) {
                registrarFalla(turnoId, correo);
            }
        } catch (RuntimeException e) {
            registrarFalla(turnoId, correo);
        }
    }

    /** Vacío si el paciente no puede recibir correos (anonimizado, C-15). */
    private Optional<MensajeEmail> armar(long turnoId, BiFunction<Turno, Paciente, MensajeEmail> plantilla) {
        Turno turno = turnos.buscarPorId(turnoId)
                .orElseThrow(() -> new RecursoNoEncontradoException("El turno no existe"));
        Paciente paciente = pacientes.buscarPorId(turno.getPacienteId())
                .orElseThrow(() -> new RecursoNoEncontradoException("El paciente del turno no existe"));
        return paciente.puedeRecibirEmails() ? Optional.of(plantilla.apply(turno, paciente)) : Optional.empty();
    }

    /** Solo el id del turno: ni el paciente, ni el token, ni el texto de error del proveedor (Ley 25.326). */
    private static void registrarFalla(long turnoId, String correo) {
        LOG.warn("turno={}: no se pudo enviar {}", turnoId, correo);
    }
}
