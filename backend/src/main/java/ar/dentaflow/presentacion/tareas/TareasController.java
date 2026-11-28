package ar.dentaflow.presentacion.tareas;

import ar.dentaflow.aplicacion.notificaciones.EnviarRecordatorios;
import ar.dentaflow.dominio.notificaciones.ResumenDeEjecucion;
import ar.dentaflow.infraestructura.seguridad.guardas.SoloTareaProgramada;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Tareas programadas que dispara un cron externo (C-18, design D7 y D9). Se autentican con el header
 * {@code X-Tarea-Token}; el JWT del personal no sirve acá.
 */
@RestController
@RequestMapping("/api/tareas")
@Tag(name = "Tareas programadas", description = "Operaciones idempotentes que dispara el cron externo")
@SecurityRequirement(name = "tareaToken")
public class TareasController {

    private final EnviarRecordatorios enviarRecordatorios;

    public TareasController(EnviarRecordatorios enviarRecordatorios) {
        this.enviarRecordatorios = enviarRecordatorios;
    }

    @SoloTareaProgramada
    @PostMapping("/recordatorios")
    @Operation(summary = "Enviar los recordatorios pendientes",
            description = "Envía el recordatorio de los turnos pendientes dentro de la antelación configurada. "
                    + "Idempotente: un turno recibe un solo recordatorio aunque se llame varias veces o a la vez")
    @ApiResponse(responseCode = "200", description = "Resumen de la ejecución, sin datos personales")
    @ApiResponse(responseCode = "401", description = "Falta el header X-Tarea-Token, no coincide o no está configurado")
    public ResumenDeEjecucion enviarRecordatorios() {
        return enviarRecordatorios.ejecutar();
    }
}
