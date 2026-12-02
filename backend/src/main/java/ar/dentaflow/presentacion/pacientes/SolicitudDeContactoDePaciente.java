package ar.dentaflow.presentacion.pacientes;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Cuerpo de {@code PUT /api/pacientes/{id}} (C-27, design D5). El formato de teléfono y email lo valida el dominio con
 * las mismas reglas del alta. El DNI no se edita.
 */
public record SolicitudDeContactoDePaciente(
        @Schema(example = "Ana") @NotBlank @Size(max = 100) String nombre,
        @Schema(example = "Gómez") @NotBlank @Size(max = 100) String apellido,
        @Schema(example = "11 5555-0000") @NotBlank @Size(max = 30) String telefono,
        @Schema(example = "ana@example.com") @NotBlank @Size(max = 254) String email) {

    /** Evita imprimir datos personales en logs o mensajes de error. */
    @Override
    public String toString() {
        return "SolicitudDeContactoDePaciente[...]";
    }
}
