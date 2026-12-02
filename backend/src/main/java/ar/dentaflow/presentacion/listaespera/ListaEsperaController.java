package ar.dentaflow.presentacion.listaespera;

import ar.dentaflow.aplicacion.listaespera.ServicioDeListaDeEspera;
import ar.dentaflow.aplicacion.notificaciones.MensajeWhatsapp;
import ar.dentaflow.aplicacion.notificaciones.ServicioDeWhatsappDeOfertas;
import ar.dentaflow.dominio.listaespera.EstadoListaEspera;
import ar.dentaflow.infraestructura.seguridad.UsuarioAutenticado;
import ar.dentaflow.infraestructura.seguridad.guardas.AdministradorORecepcion;
import ar.dentaflow.presentacion.turnos.WhatsappController.MensajeWhatsappRespuesta;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/lista-espera")
@Tag(name = "Lista de espera", description = "Gestión interna de la lista de espera (recepción y administrador)")
@SecurityRequirement(name = "bearerAuth")
public class ListaEsperaController {

    private final ServicioDeListaDeEspera servicio;
    private final ServicioDeWhatsappDeOfertas whatsapp;

    public ListaEsperaController(ServicioDeListaDeEspera servicio, ServicioDeWhatsappDeOfertas whatsapp) {
        this.servicio = servicio;
        this.whatsapp = whatsapp;
    }

    @AdministradorORecepcion
    @GetMapping
    @Operation(summary = "Listar entradas de lista de espera")
    public List<ListaEsperaRespuesta> listar(@RequestParam(required = false) String estado) {
        EstadoListaEspera estadoEnum = (estado == null || estado.isBlank())
                ? null
                : EstadoListaEspera.desdeCodigo(estado.strip());
        return servicio.listar(estadoEnum).stream().map(ListaEsperaRespuesta::de).toList();
    }

    @AdministradorORecepcion
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Registrar paciente en la lista de espera")
    public ListaEsperaRespuesta registrar(@Valid @RequestBody SolicitudCrearListaEspera solicitud,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        return ListaEsperaRespuesta.de(servicio.registrar(solicitud.aSolicitud(), usuario.id()));
    }

    @AdministradorORecepcion
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Dar de baja una entrada activa de la lista de espera")
    public void darDeBaja(@PathVariable long id) {
        servicio.darDeBaja(id);
    }

    @AdministradorORecepcion
    @GetMapping("/{id}/whatsapp")
    @Operation(summary = "Mensaje de WhatsApp de una oferta en curso",
            description = "Arma el aviso de una entrada en estado ofrecida con la prestación, el horario ofrecido y el "
                    + "vencimiento, y el enlace wa.me con el teléfono del paciente (null si no es utilizable). No "
                    + "incluye el token ni el enlace de aceptación, que solo viajan por email. No envía nada.")
    @ApiResponse(responseCode = "200", description = "Mensaje y enlace (o enlace null)")
    @ApiResponse(responseCode = "401", description = "Sin sesión")
    @ApiResponse(responseCode = "403", description = "El rol no es administrador ni recepción")
    @ApiResponse(responseCode = "404", description = "La entrada no existe")
    @ApiResponse(responseCode = "409", description = "La entrada no tiene una oferta en curso")
    public ResponseEntity<MensajeWhatsappRespuesta> whatsapp(@PathVariable long id) {
        MensajeWhatsapp mensaje = whatsapp.prepararPara(id);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new MensajeWhatsappRespuesta(mensaje.mensaje(), mensaje.enlace()));
    }
}
