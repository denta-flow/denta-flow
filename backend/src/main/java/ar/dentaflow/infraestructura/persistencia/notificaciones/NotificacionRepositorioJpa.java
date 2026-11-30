package ar.dentaflow.infraestructura.persistencia.notificaciones;

import ar.dentaflow.dominio.notificaciones.CandidatoARecordatorio;
import ar.dentaflow.dominio.notificaciones.EstadoNotificacion;
import ar.dentaflow.dominio.notificaciones.Notificacion;
import ar.dentaflow.dominio.notificaciones.NotificacionRepositorio;
import ar.dentaflow.dominio.notificaciones.PoliticaDeRecordatorio;
import ar.dentaflow.dominio.notificaciones.TipoNotificacion;
import ar.dentaflow.dominio.turnos.EstadoTurno;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

/**
 * Implementación Spring Data del puerto {@link NotificacionRepositorio}. Extiende {@link Repository} y no
 * {@code CrudRepository}: sin {@code delete*}.
 */
public interface NotificacionRepositorioJpa extends Repository<Notificacion, Long>, NotificacionRepositorio {

    Notificacion save(Notificacion notificacion);

    Optional<Notificacion> findById(Long id);

    Optional<Notificacion> findByTurnoIdAndTipo(Long turnoId, TipoNotificacion tipo);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT n FROM Notificacion n WHERE n.id = :id")
    Optional<Notificacion> buscarBloqueandoPorId(@Param("id") Long id);

    /** Design D3: entity joins sin relaciones mapeadas; usa el índice {@code (estado, inicio)} de {@code turno}. */
    @Query("""
            SELECT new ar.dentaflow.dominio.notificaciones.CandidatoARecordatorio(
                t.id, t.inicio, n.id, n.estado, n.intentos, n.motivoFallo, n.actualizadaEn)
            FROM Turno t
            JOIN Paciente p ON p.id = t.pacienteId
            LEFT JOIN Notificacion n ON n.turnoId = t.id AND n.tipo = :tipo
            WHERE t.estado = :pendiente
              AND t.inicio > :desde AND t.inicio <= :hasta
              AND p.anonimizadoEn IS NULL
              AND (n.id IS NULL OR (n.estado IN :reintentables AND n.intentos < :maxIntentos))
            ORDER BY t.inicio, t.id
            """)
    List<CandidatoARecordatorio> buscarCandidatos(@Param("tipo") TipoNotificacion tipo,
            @Param("pendiente") EstadoTurno pendiente, @Param("desde") Instant desde, @Param("hasta") Instant hasta,
            @Param("reintentables") Collection<EstadoNotificacion> reintentables,
            @Param("maxIntentos") int maxIntentos);

    /**
     * C-22 design D4: turnos pendientes sin empezar con el recordatorio enviado hasta {@code limite} y su segundo
     * aviso, si tiene. Entity joins sin relaciones mapeadas; la clave única {@code (turno_id, tipo)} deja una fila
     * por turno.
     */
    @Query("""
            SELECT new ar.dentaflow.dominio.notificaciones.CandidatoARecordatorio(
                t.id, t.inicio, n.id, n.estado, n.intentos, n.motivoFallo, n.actualizadaEn)
            FROM Turno t
            JOIN Paciente p ON p.id = t.pacienteId
            JOIN Notificacion r ON r.turnoId = t.id AND r.tipo = :recordatorio AND r.estado = :enviada
            LEFT JOIN Notificacion n ON n.turnoId = t.id AND n.tipo = :reintento
            WHERE t.estado = :pendiente
              AND t.inicio > :ahora
              AND r.enviadaEn <= :limite
              AND p.anonimizadoEn IS NULL
              AND (n.id IS NULL OR (n.estado IN :reintentables AND n.intentos < :maxIntentos))
            ORDER BY t.inicio, t.id
            """)
    List<CandidatoARecordatorio> buscarCandidatosAReintento(@Param("recordatorio") TipoNotificacion recordatorio,
            @Param("enviada") EstadoNotificacion enviada, @Param("reintento") TipoNotificacion reintento,
            @Param("pendiente") EstadoTurno pendiente, @Param("ahora") Instant ahora, @Param("limite") Instant limite,
            @Param("reintentables") Collection<EstadoNotificacion> reintentables,
            @Param("maxIntentos") int maxIntentos);

    @Override
    default Notificacion guardar(Notificacion notificacion) {
        return save(notificacion);
    }

    @Override
    default Optional<Notificacion> buscarPorId(Long id) {
        return findById(id);
    }

    @Override
    default List<CandidatoARecordatorio> candidatosARecordatorio(Instant desde, Instant hasta) {
        return buscarCandidatos(TipoNotificacion.RECORDATORIO, EstadoTurno.PENDIENTE, desde, hasta,
                List.of(EstadoNotificacion.FALLIDA, EstadoNotificacion.EN_CURSO), PoliticaDeRecordatorio.MAX_INTENTOS);
    }

    @Override
    default List<CandidatoARecordatorio> candidatosAReintento(Instant ahora, Instant limite) {
        return buscarCandidatosAReintento(TipoNotificacion.RECORDATORIO, EstadoNotificacion.ENVIADA,
                TipoNotificacion.REINTENTO, EstadoTurno.PENDIENTE, ahora, limite,
                List.of(EstadoNotificacion.FALLIDA, EstadoNotificacion.EN_CURSO), PoliticaDeRecordatorio.MAX_INTENTOS);
    }

    @Override
    default Optional<Notificacion> bloquearPorId(Long id) {
        return buscarBloqueandoPorId(id);
    }

    @Override
    default Optional<Notificacion> buscarPorTurnoYTipo(Long turnoId, TipoNotificacion tipo) {
        return findByTurnoIdAndTipo(turnoId, tipo);
    }
}
