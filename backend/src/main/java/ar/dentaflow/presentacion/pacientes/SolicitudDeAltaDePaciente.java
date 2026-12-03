package ar.dentaflow.presentacion.pacientes;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Cuerpo de {@code POST /api/pacientes} (C-29, design D8). El formato del DNI, el teléfono y el email lo valida el
 * dominio con las mismas reglas de la reserva y de la recepción. El email es opcional, como en la recepción.
 */
public record SolicitudDeAltaDePaciente(
        @Schema(example = "30123456") @NotBlank @Size(max = 20) String dni,
        @Schema(example = "Ana") @NotBlank @Size(max = 100) String nombre,
        @Schema(example = "Gómez") @NotBlank @Size(max = 100) String apellido,
        @Schema(example = "11 5555-0000") @NotBlank @Size(max = 30) String telefono,
        @Schema(example = "ana@example.com") @Size(max = 254) String email) {

    /** Evita imprimir datos personales en logs o mensajes de error. */
    @Override
    public String toString() {
        return "SolicitudDeAltaDePaciente[...]";
    }
}
