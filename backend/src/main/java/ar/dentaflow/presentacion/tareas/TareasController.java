package ar.dentaflow.presentacion.tareas;

import ar.dentaflow.aplicacion.notificaciones.EjecutarAvisosProgramados;
import ar.dentaflow.aplicacion.notificaciones.ResumenDeTareaDeAvisos;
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

    private final EjecutarAvisosProgramados avisos;

    public TareasController(EjecutarAvisosProgramados avisos) {
        this.avisos = avisos;
    }

    @SoloTareaProgramada
    @PostMapping("/recordatorios")
    @Operation(summary = "Enviar los recordatorios y los segundos avisos pendientes",
            description = "Envía el recordatorio de los turnos pendientes dentro de la antelación configurada y "
                    + "después el segundo aviso a los que siguen pendientes X horas después del recordatorio "
                    + "(reintento-confirmacion-horas). Idempotente: un turno recibe un solo recordatorio y un solo "
                    + "segundo aviso aunque se llame varias veces o a la vez")
    @ApiResponse(responseCode = "200", description = "Resumen de los recordatorios y, en reintentos, de los segundos "
            + "avisos, sin datos personales")
    @ApiResponse(responseCode = "401", description = "Falta el header X-Tarea-Token, no coincide o no está configurado")
    public ResumenDeTareaDeAvisos enviarRecordatorios() {
        return avisos.ejecutar();
    }
}
