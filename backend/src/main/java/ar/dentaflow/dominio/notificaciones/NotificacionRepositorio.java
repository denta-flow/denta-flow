package ar.dentaflow.dominio.notificaciones;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

/**
 * Puerto de persistencia de notificaciones. Sin borrado: el registro del envío es evidencia. La base garantiza una
 * sola notificación por turno y tipo ({@code uk_notificacion_turno_tipo}).
 */
public interface NotificacionRepositorio {

    Notificacion guardar(Notificacion notificacion);

    Optional<Notificacion> buscarPorId(Long id);

    Optional<Notificacion> buscarPorTurnoYTipo(Long turnoId, TipoNotificacion tipo);

    /**
     * Lee la notificación bloqueando su fila hasta el fin de la transacción ({@code SELECT ... FOR UPDATE}): dos
     * ejecuciones de C-18 no pueden reclamar a la vez el mismo reintento (design D4).
     */
    Optional<Notificacion> bloquearPorId(Long id);

    /**
     * Turnos {@code pendiente} de pacientes no anonimizados que empiezan después de {@code desde} y hasta
     * {@code hasta} inclusive, sin recordatorio o con uno {@code fallida} o {@code en_curso} con intentos disponibles,
     * ordenados por inicio (C-18, design D3). Si corresponde reintentar lo decide {@link PoliticaDeRecordatorio}.
     */
    List<CandidatoARecordatorio> candidatosARecordatorio(Instant desde, Instant hasta);

    /**
     * Turnos {@code pendiente} que empiezan después de {@code ahora}, de pacientes no anonimizados, con el
     * recordatorio {@code enviada} en {@code limite} o antes, sin segundo aviso o con uno {@code fallida} o
     * {@code en_curso} con intentos disponibles, ordenados por inicio (C-22, design D4). Los datos de notificación del
     * candidato son los del segundo aviso.
     */
    List<CandidatoARecordatorio> candidatosAReintento(Instant ahora, Instant limite);
}
