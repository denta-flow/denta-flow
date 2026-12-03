package ar.dentaflow.presentacion.pacientes;

import ar.dentaflow.aplicacion.pacientes.ConsultaDePacientes;
import ar.dentaflow.aplicacion.pacientes.DatosPaciente;
import ar.dentaflow.aplicacion.pacientes.FiltroDePacientes;
import ar.dentaflow.aplicacion.pacientes.ServicioDePacientes;
import ar.dentaflow.dominio.pacientes.Paciente;
import ar.dentaflow.infraestructura.seguridad.UsuarioAutenticado;
import ar.dentaflow.infraestructura.seguridad.guardas.AdministradorORecepcion;
import ar.dentaflow.infraestructura.seguridad.guardas.PersonalInterno;
import ar.dentaflow.presentacion.pacientes.PacientesDelPanelRespuestas.FichaRespuesta;
import ar.dentaflow.presentacion.pacientes.PacientesDelPanelRespuestas.FilaRespuesta;
import ar.dentaflow.presentacion.pacientes.PacientesDelPanelRespuestas.PaginaRespuesta;
import ar.dentaflow.presentacion.pacientes.PacientesDelPanelRespuestas.TurnoRespuesta;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Sección Pacientes del panel (C-27; spec panel-pacientes). Búsqueda, ficha e historial para todo el personal interno,
 * con el alcance de "propios" para el rol profesional; edición del contacto solo para administrador y recepción. El
 * texto buscado viaja en el cuerpo (Ley 25.326) y las respuestas no se cachean.
 */
@RestController
@RequestMapping("/api/pacientes")
@Tag(name = "Pacientes", description = "Datos personales de pacientes (Ley 25.326)")
@SecurityRequirement(name = "bearerAuth")
public class PacientePanelController {

    private final ConsultaDePacientes consulta;
    private final ServicioDePacientes pacientes;

    public PacientePanelController(ConsultaDePacientes consulta, ServicioDePacientes pacientes) {
        this.consulta = consulta;
        this.pacientes = pacientes;
    }

    @PersonalInterno
    @PostMapping("/consulta")
    @Operation(summary = "Buscar pacientes (paginado)",
            description = "Busca por nombre, apellido, nombre completo, DNI o email, sin distinguir mayúsculas. El texto "
                    + "viaja en el cuerpo, nunca en la URL. El rol profesional solo ve a sus pacientes y sus turnos.")
    @ApiResponse(responseCode = "200", description = "Página de pacientes con el total de coincidencias")
    @ApiResponse(responseCode = "400", description = "Página o tamaño fuera de rango, o texto demasiado largo")
    @ApiResponse(responseCode = "401", description = "Sin sesión")
    @ApiResponse(responseCode = "403", description = "Profesional sin profesional vinculado")
    public ResponseEntity<PaginaRespuesta> buscar(@Valid @RequestBody SolicitudDeConsultaDePacientes solicitud,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        PaginaRespuesta pagina = PaginaRespuesta.de(consulta.buscar(solicitud.texto(),
                FiltroDePacientes.desdeCodigo(solicitud.filtro()), solicitud.pagina(), solicitud.tamano(),
                usuario.rol(), usuario.profesionalId()));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(pagina);
    }

    @AdministradorORecepcion
    @PostMapping
    @Operation(summary = "Dar de alta un paciente",
            description = "DNI, nombre, apellido, teléfono y email opcional, con las validaciones de la recepción. "
                    + "Un DNI ya registrado no se modifica.")
    @ApiResponse(responseCode = "201", description = "Paciente creado, como fila de la sección")
    @ApiResponse(responseCode = "400", description = "Datos faltantes o con formato inválido")
    @ApiResponse(responseCode = "401", description = "Sin sesión")
    @ApiResponse(responseCode = "403", description = "El rol no es administrador ni recepción")
    @ApiResponse(responseCode = "409", description = "Ya hay un paciente con ese DNI")
    public ResponseEntity<FilaRespuesta> darDeAlta(@Valid @RequestBody SolicitudDeAltaDePaciente solicitud) {
        Paciente paciente = pacientes.darDeAlta(new DatosPaciente(solicitud.dni(), solicitud.nombre(),
                solicitud.apellido(), solicitud.telefono(), solicitud.email(), null));
        return ResponseEntity.created(URI.create("/api/pacientes/" + paciente.getId()))
                .cacheControl(CacheControl.noStore()).body(FilaRespuesta.nueva(paciente));
    }

    @PersonalInterno
    @GetMapping("/{id}")
    @Operation(summary = "Ficha del paciente",
            description = "Contacto y resumen de turnos: asistidos, pendientes (pendiente o confirmado), cancelados y "
                    + "ausencias. No es una ficha clínica.")
    @ApiResponse(responseCode = "200", description = "Ficha del paciente")
    @ApiResponse(responseCode = "401", description = "Sin sesión")
    @ApiResponse(responseCode = "404", description = "No existe, fue anonimizado o no tiene turnos del profesional")
    public ResponseEntity<FichaRespuesta> ficha(@PathVariable long id,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        FichaRespuesta ficha = FichaRespuesta.de(consulta.ficha(id, usuario.rol(), usuario.profesionalId()));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(ficha);
    }

    @PersonalInterno
    @GetMapping("/{id}/turnos")
    @Operation(summary = "Historial de turnos del paciente",
            description = "Del más reciente al más antiguo, con prestación, profesional y sillón. Sin token de acceso.")
    @ApiResponse(responseCode = "200", description = "Turnos del paciente")
    @ApiResponse(responseCode = "401", description = "Sin sesión")
    @ApiResponse(responseCode = "404", description = "No existe, fue anonimizado o no tiene turnos del profesional")
    public ResponseEntity<List<TurnoRespuesta>> historial(@PathVariable long id,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        List<TurnoRespuesta> turnos = consulta.historial(id, usuario.rol(), usuario.profesionalId()).stream()
                .map(TurnoRespuesta::de)
                .toList();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(turnos);
    }

    @AdministradorORecepcion
    @PutMapping("/{id}")
    @Operation(summary = "Editar el contacto del paciente",
            description = "Reemplaza nombre, apellido, teléfono y email con las validaciones del alta. El DNI no cambia.")
    @ApiResponse(responseCode = "200", description = "Contacto actualizado")
    @ApiResponse(responseCode = "400", description = "Datos faltantes o con formato inválido")
    @ApiResponse(responseCode = "401", description = "Sin sesión")
    @ApiResponse(responseCode = "403", description = "El rol no es administrador ni recepción")
    @ApiResponse(responseCode = "404", description = "No hay un paciente con ese id")
    @ApiResponse(responseCode = "409", description = "El paciente fue dado de baja (anonimizado)")
    public ResponseEntity<PacienteRespuesta> editar(@PathVariable long id,
            @Valid @RequestBody SolicitudDeContactoDePaciente solicitud) {
        PacienteRespuesta paciente = PacienteRespuesta.de(pacientes.actualizarContacto(id, solicitud.nombre(),
                solicitud.apellido(), solicitud.telefono(), solicitud.email()));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(paciente);
    }
}
