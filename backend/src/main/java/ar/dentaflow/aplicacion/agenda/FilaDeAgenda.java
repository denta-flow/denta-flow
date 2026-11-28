package ar.dentaflow.aplicacion.agenda;

import ar.dentaflow.dominio.notificaciones.EstadoNotificacion;
import ar.dentaflow.dominio.turnos.EstadoTurno;
import ar.dentaflow.dominio.turnos.OrigenTurno;
import java.time.Instant;

/**
 * Un turno tal como lo muestra la agenda: proyección de solo lectura, sin DNI, teléfono, email ni token del
 * paciente (Ley 25.326, spec "Datos de cada turno en la agenda"). Un paciente anonimizado (C-15) llega con los
 * valores sustitutos de su nombre y apellido.
 *
 * @param estadoReintento estado del segundo aviso de confirmación del turno (C-22), {@code null} si no tiene
 */
public record FilaDeAgenda(
        Long turnoId,
        Instant inicio,
        Instant fin,
        EstadoTurno estado,
        OrigenTurno origen,
        boolean esSobreturno,
        String pacienteNombre,
        String pacienteApellido,
        Long prestacionId,
        String prestacionNombre,
        Long profesionalId,
        String profesionalNombre,
        String profesionalApellido,
        Long sillonId,
        String sillonNombre,
        EstadoNotificacion estadoReintento) {

    /**
     * C-22 design D7: el turno sigue {@code pendiente} y ya se le disparó el segundo aviso (enviado, fallido o en
     * curso). Recepción lo ve como alerta en la agenda.
     */
    public boolean sinConfirmar() {
        return estado == EstadoTurno.PENDIENTE && estadoReintento != null
                && estadoReintento != EstadoNotificacion.OMITIDA;
    }
}
