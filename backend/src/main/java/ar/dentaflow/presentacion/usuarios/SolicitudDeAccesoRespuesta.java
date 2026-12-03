package ar.dentaflow.presentacion.usuarios;

import ar.dentaflow.dominio.usuarios.SolicitudDeAcceso;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;

/** Solicitud de acceso pendiente, para el administrador; nunca incluye la credencial (C-29). */
@Schema(description = "Solicitud de acceso pendiente, sin datos de la credencial")
public record SolicitudDeAccesoRespuesta(
        Long id,
        String nombre,
        String email,
        @Schema(allowableValues = {"recepcion", "profesional"}) String rolSolicitado,
        Instant creadaEn) {

    public static SolicitudDeAccesoRespuesta de(SolicitudDeAcceso solicitud) {
        return new SolicitudDeAccesoRespuesta(solicitud.getId(), solicitud.getNombre(), solicitud.getEmail(),
                solicitud.getRolSolicitado().codigo(), solicitud.getCreadaEn());
    }
}
