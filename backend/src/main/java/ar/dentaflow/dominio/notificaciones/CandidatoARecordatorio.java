package ar.dentaflow.dominio.notificaciones;

import java.time.Instant;

/**
 * Turno pendiente dentro de la ventana del recordatorio (C-18, design D3), con su notificación de recordatorio si ya
 * tiene una. Sin datos del paciente: los lee quien envía, justo antes de enviar.
 *
 * @param notificacionId {@code null} si el turno todavía no tiene recordatorio; entonces también lo son los demás
 *                       datos de la notificación
 */
public record CandidatoARecordatorio(Long turnoId, Instant inicio, Long notificacionId, EstadoNotificacion estado,
        Integer intentos, MotivoFallo motivo, Instant actualizadaEn) {

    public boolean sinNotificacion() {
        return notificacionId == null;
    }
}
