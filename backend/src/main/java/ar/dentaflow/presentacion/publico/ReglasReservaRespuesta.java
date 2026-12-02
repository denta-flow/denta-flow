package ar.dentaflow.presentacion.publico;

import io.swagger.v3.oas.annotations.media.Schema;

/** Reglas de la reserva que el paciente puede conocer de antemano (C-26, design D3): sin datos personales. */
@Schema(description = "Reglas públicas de la reserva online")
public record ReglasReservaRespuesta(
        @Schema(description = "Horas mínimas de anticipación para reservar, reprogramar o cancelar", example = "24")
        long anticipacionMinimaHoras,
        @Schema(description = "Cantidad máxima de días que abarca una consulta de horarios disponibles", example = "14")
        int diasMaximosConsulta) {
}
