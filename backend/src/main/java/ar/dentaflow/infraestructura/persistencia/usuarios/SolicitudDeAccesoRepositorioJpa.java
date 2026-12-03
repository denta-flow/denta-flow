package ar.dentaflow.infraestructura.persistencia.usuarios;

import ar.dentaflow.dominio.usuarios.EstadoSolicitudDeAcceso;
import ar.dentaflow.dominio.usuarios.SolicitudDeAcceso;
import ar.dentaflow.dominio.usuarios.SolicitudDeAccesoRepositorio;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

/** Implementación Spring Data del puerto {@link SolicitudDeAccesoRepositorio} (C-29); sin borrado. */
public interface SolicitudDeAccesoRepositorioJpa
        extends Repository<SolicitudDeAcceso, Long>, SolicitudDeAccesoRepositorio {

    SolicitudDeAcceso save(SolicitudDeAcceso solicitud);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from SolicitudDeAcceso s where s.id = :id")
    Optional<SolicitudDeAcceso> findPorIdBloqueando(@Param("id") Long id);

    @Query("select count(s) > 0 from SolicitudDeAcceso s where s.email = :email and s.estado = :estado")
    boolean existeConEstado(@Param("email") String email, @Param("estado") EstadoSolicitudDeAcceso estado);

    @Query("select s from SolicitudDeAcceso s where s.estado = :estado order by s.creadaEn, s.id")
    List<SolicitudDeAcceso> findConEstado(@Param("estado") EstadoSolicitudDeAcceso estado);

    @Override
    default SolicitudDeAcceso guardar(SolicitudDeAcceso solicitud) {
        return save(solicitud);
    }

    @Override
    default Optional<SolicitudDeAcceso> buscarPorIdParaResolver(Long id) {
        return findPorIdBloqueando(id);
    }

    @Override
    default boolean existePendienteConEmail(String emailNormalizado) {
        return existeConEstado(emailNormalizado, EstadoSolicitudDeAcceso.PENDIENTE);
    }

    @Override
    default List<SolicitudDeAcceso> pendientes() {
        return findConEstado(EstadoSolicitudDeAcceso.PENDIENTE);
    }
}
