package ar.dentaflow.presentacion.pacientes;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Cuerpo de {@code POST /api/pacientes/consulta} (C-27, design D1). El texto puede ser un DNI o un email: viaja en el
 * cuerpo y nunca en la URL (Ley 25.326).
 */
public record SolicitudDeConsultaDePacientes(
        @Schema(description = "Nombre, apellido, DNI (con o sin puntos) o email; vacío lista a todos",
                example = "gomez") @Size(max = 100) String texto,
        @Schema(description = "Página, desde 0", example = "0") @Min(0) Integer pagina,
        @Schema(description = "Pacientes por página, de 1 a 50 (10 por defecto)", example = "10") @Min(1) @Max(50)
        Integer tamano,
        @Schema(description = "Filtro rápido (C-29); vacío es todos",
                allowableValues = {"todos", "con_turnos", "con_ausencias"})
        @Pattern(regexp = "todos|con_turnos|con_ausencias", message = "Filtro de pacientes desconocido")
        String filtro) {

    /** Evita imprimir el texto buscado en logs o mensajes de error. */
    @Override
    public String toString() {
        return "SolicitudDeConsultaDePacientes[...]";
    }
}
