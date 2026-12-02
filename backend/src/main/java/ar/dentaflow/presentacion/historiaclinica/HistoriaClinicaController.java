package ar.dentaflow.presentacion.historiaclinica;

import ar.dentaflow.aplicacion.historiaclinica.ServicioDeHistoriaClinica;
import ar.dentaflow.aplicacion.historiaclinica.ServicioDeHistoriaClinica.Solicitante;
import ar.dentaflow.infraestructura.seguridad.UsuarioAutenticado;
import ar.dentaflow.infraestructura.seguridad.guardas.ProfesionalOAdministrador;
import ar.dentaflow.infraestructura.seguridad.guardas.SoloProfesional;
import ar.dentaflow.presentacion.historiaclinica.HistoriaClinicaRespuestas.AntecedentesRespuesta;
import ar.dentaflow.presentacion.historiaclinica.HistoriaClinicaRespuestas.EvolucionRespuesta;
import ar.dentaflow.presentacion.historiaclinica.HistoriaClinicaRespuestas.HistoriaRespuesta;
import ar.dentaflow.presentacion.historiaclinica.HistoriaClinicaRespuestas.VersionRespuesta;
import ar.dentaflow.presentacion.historiaclinica.SolicitudesDeHistoriaClinica.SolicitudDeAntecedentes;
import ar.dentaflow.presentacion.historiaclinica.SolicitudesDeHistoriaClinica.SolicitudDeEvolucion;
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
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Historia clínica odontológica (C-28; spec historia-clinica). Recepción recibe 403 en todo; el administrador solo lee
 * (auditoría); el profesional lee la historia de sus pacientes y escribe si los atendió. Respuestas sin caché: es un dato
 * sensible (Ley 25.326, art. 2; Ley 26.529).
 */
@RestController
@RequestMapping("/api/pacientes/{id}/historia-clinica")
@Tag(name = "Historia clínica", description = "Antecedentes y evoluciones odontológicas (Ley 26.529)")
@SecurityRequirement(name = "bearerAuth")
public class HistoriaClinicaController {

    private final ServicioDeHistoriaClinica servicio;

    public HistoriaClinicaController(ServicioDeHistoriaClinica servicio) {
        this.servicio = servicio;
    }

    private static Solicitante solicitante(UsuarioAutenticado usuario) {
        return new Solicitante(usuario.id(), usuario.rol(), usuario.profesionalId());
    }

    @ProfesionalOAdministrador
    @GetMapping
    @Operation(summary = "Historia clínica del paciente",
            description = "Antecedentes, evoluciones de la más reciente a la más antigua y los turnos atendidos por el "
                    + "profesional. El administrador la consulta en modo auditoría (solo lectura).")
    @ApiResponse(responseCode = "200", description = "Historia clínica")
    @ApiResponse(responseCode = "401", description = "Sin sesión")
    @ApiResponse(responseCode = "403", description = "Recepción no accede a la historia clínica")
    @ApiResponse(responseCode = "404", description = "No existe, fue dado de baja o no tiene turnos del profesional")
    public ResponseEntity<HistoriaRespuesta> consultar(@PathVariable long id,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        HistoriaRespuesta historia = HistoriaRespuesta.de(servicio.consultar(id, solicitante(usuario)));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(historia);
    }

    @SoloProfesional
    @PutMapping("/antecedentes")
    @Operation(summary = "Crear o actualizar los antecedentes clínicos",
            description = "Solo el profesional que atendió al paciente. Guarda la versión anterior (historia "
                    + "inalterable).")
    @ApiResponse(responseCode = "200", description = "Antecedentes guardados")
    @ApiResponse(responseCode = "400", description = "Textos demasiado largos")
    @ApiResponse(responseCode = "403", description = "No es profesional o no atendió al paciente")
    @ApiResponse(responseCode = "404", description = "No existe, fue dado de baja o no tiene turnos del profesional")
    public ResponseEntity<AntecedentesRespuesta> actualizarAntecedentes(@PathVariable long id,
            @Valid @RequestBody SolicitudDeAntecedentes solicitud,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        AntecedentesRespuesta antecedentes = AntecedentesRespuesta.de(
                servicio.actualizarAntecedentes(id, solicitante(usuario), solicitud.contenido()));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(antecedentes);
    }

    @SoloProfesional
    @PostMapping("/evoluciones")
    @Operation(summary = "Registrar una evolución clínica",
            description = "Solo el profesional que atendió al paciente. El turno, si se indica, debe ser una atención "
                    + "suya con este paciente en la misma fecha.")
    @ApiResponse(responseCode = "201", description = "Evolución registrada")
    @ApiResponse(responseCode = "400", description = "Datos faltantes, pieza inválida, fecha futura o turno inválido")
    @ApiResponse(responseCode = "403", description = "No es profesional o no atendió al paciente")
    @ApiResponse(responseCode = "404", description = "No existe, fue dado de baja o no tiene turnos del profesional")
    public ResponseEntity<EvolucionRespuesta> registrar(@PathVariable long id,
            @Valid @RequestBody SolicitudDeEvolucion solicitud,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        EvolucionRespuesta evolucion = EvolucionRespuesta.de(
                servicio.registrar(id, solicitante(usuario), solicitud.contenido()));
        return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore()).body(evolucion);
    }

    @SoloProfesional
    @PutMapping("/evoluciones/{evolucionId}")
    @Operation(summary = "Editar una evolución propia",
            description = "Solo quien la registró. Guarda la versión anterior antes de cambiarla.")
    @ApiResponse(responseCode = "200", description = "Evolución editada")
    @ApiResponse(responseCode = "400", description = "Datos faltantes, pieza inválida, fecha futura o turno inválido")
    @ApiResponse(responseCode = "403", description = "No es el autor de la evolución o no atendió al paciente")
    @ApiResponse(responseCode = "404", description = "No existe el paciente o la evolución no es suya")
    public ResponseEntity<EvolucionRespuesta> editar(@PathVariable long id, @PathVariable long evolucionId,
            @Valid @RequestBody SolicitudDeEvolucion solicitud,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        EvolucionRespuesta evolucion = EvolucionRespuesta.de(
                servicio.editar(id, evolucionId, solicitante(usuario), solicitud.contenido()));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(evolucion);
    }

    @ProfesionalOAdministrador
    @GetMapping("/evoluciones/{evolucionId}/versiones")
    @Operation(summary = "Versiones anteriores de una evolución",
            description = "Contenido anterior a cada edición, de la más reciente a la más antigua.")
    @ApiResponse(responseCode = "200", description = "Versiones anteriores")
    @ApiResponse(responseCode = "403", description = "Recepción no accede a la historia clínica")
    @ApiResponse(responseCode = "404", description = "No existe el paciente o la evolución no es suya")
    public ResponseEntity<List<VersionRespuesta>> versiones(@PathVariable long id, @PathVariable long evolucionId,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        List<VersionRespuesta> versiones = servicio.versiones(id, evolucionId, solicitante(usuario)).stream()
                .map(VersionRespuesta::de)
                .toList();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(versiones);
    }
}
