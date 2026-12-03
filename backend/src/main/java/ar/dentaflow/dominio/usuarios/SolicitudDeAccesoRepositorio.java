package ar.dentaflow.dominio.usuarios;

import java.util.List;
import java.util.Optional;

/** Puerto de persistencia de las solicitudes de acceso del personal (C-29). Sin borrado: quedan resueltas. */
public interface SolicitudDeAccesoRepositorio {

    SolicitudDeAcceso guardar(SolicitudDeAcceso solicitud);

    /** Busca bloqueando la fila, para que dos administradores no resuelvan la misma solicitud. */
    Optional<SolicitudDeAcceso> buscarPorIdParaResolver(Long id);

    boolean existePendienteConEmail(String emailNormalizado);

    /** Pendientes, de la más antigua a la más nueva. */
    List<SolicitudDeAcceso> pendientes();
}
