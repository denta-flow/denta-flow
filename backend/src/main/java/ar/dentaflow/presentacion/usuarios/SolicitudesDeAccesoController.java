package ar.dentaflow.presentacion.usuarios;

import ar.dentaflow.aplicacion.usuarios.ServicioDeSolicitudesDeAcceso;
import ar.dentaflow.dominio.usuarios.Rol;
import ar.dentaflow.infraestructura.seguridad.UsuarioAutenticado;
import ar.dentaflow.infraestructura.seguridad.guardas.SoloAdministrador;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Solicitudes de acceso del personal, para el administrador (C-29, spec solicitud-acceso-personal). */
@RestController
@RequestMapping("/api/usuarios/solicitudes")
@Tag(name = "Usuarios", description = "Gestión de usuarios y roles por el administrador")
@SecurityRequirement(name = "bearerAuth")
public class SolicitudesDeAccesoController {

    private final ServicioDeSolicitudesDeAcceso servicio;

    public SolicitudesDeAccesoController(ServicioDeSolicitudesDeAcceso servicio) {
        this.servicio = servicio;
    }

    @SoloAdministrador
    @GetMapping
    @Operation(summary = "Listar las solicitudes de acceso pendientes", description = "De la más antigua a la más nueva")
    public List<SolicitudDeAccesoRespuesta> pendientes() {
        return servicio.pendientes().stream().map(SolicitudDeAccesoRespuesta::de).toList();
    }

    @SoloAdministrador
    @PostMapping("/{id}/aprobar")
    @Operation(summary = "Aprobar una solicitud y crear el usuario",
            description = "La persona ingresa con la contraseña que eligió al pedir acceso")
    @ApiResponse(responseCode = "200", description = "Usuario creado y activo")
    @ApiResponse(responseCode = "400", description = "Rol no permitido o profesional sin vincular")
    @ApiResponse(responseCode = "404", description = "No existe la solicitud")
    @ApiResponse(responseCode = "409", description = "Solicitud ya resuelta, email en uso o profesional con usuario")
    public UsuarioRespuesta aprobar(@AuthenticationPrincipal UsuarioAutenticado actor, @PathVariable Long id,
            @Valid @RequestBody AprobarSolicitudPedido pedido) {
        return UsuarioRespuesta.de(servicio.aprobar(actor.id(), id, Rol.desdeCodigo(pedido.rol()),
                pedido.profesionalId()));
    }

    @SoloAdministrador
    @PostMapping("/{id}/rechazar")
    @Operation(summary = "Rechazar una solicitud")
    @ApiResponse(responseCode = "204", description = "Solicitud rechazada; no se crea ningún usuario")
    @ApiResponse(responseCode = "409", description = "Solicitud ya resuelta")
    public ResponseEntity<Void> rechazar(@AuthenticationPrincipal UsuarioAutenticado actor, @PathVariable Long id) {
        servicio.rechazar(actor.id(), id);
        return ResponseEntity.noContent().build();
    }
}
