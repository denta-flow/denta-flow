package ar.dentaflow.presentacion.historiaclinica;

import ar.dentaflow.dominio.historiaclinica.ContenidoDeEvolucion;
import ar.dentaflow.dominio.historiaclinica.ContenidoDeFicha;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * Cuerpos de los endpoints de escritura de la historia clínica (C-28). Los mensajes de validación nunca repiten el
 * texto clínico recibido (design D6) y {@code toString} no lo imprime.
 */
public final class SolicitudesDeHistoriaClinica {

    private SolicitudesDeHistoriaClinica() {
    }

    /** Cuerpo de {@code PUT .../historia-clinica/antecedentes}. Todos los campos son opcionales. */
    public record SolicitudDeAntecedentes(
            @Schema(example = "Penicilina") @Size(max = 1000, message = "Hasta 1000 caracteres") String alergias,
            @Schema(example = "Enalapril 10 mg") @Size(max = 1000, message = "Hasta 1000 caracteres")
            String medicacionActual,
            @Schema(example = "Hipertensión controlada") @Size(max = 2000, message = "Hasta 2000 caracteres")
            String antecedentesMedicos,
            @Size(max = 2000, message = "Hasta 2000 caracteres") String observacionesGenerales) {

        ContenidoDeFicha contenido() {
            return new ContenidoDeFicha(alergias, medicacionActual, antecedentesMedicos, observacionesGenerales);
        }

        @Override
        public String toString() {
            return "SolicitudDeAntecedentes[...]";
        }
    }

    /** Cuerpo de {@code POST} y {@code PUT} de una evolución. */
    public record SolicitudDeEvolucion(
            @Schema(description = "Turno atendido (asistio) del mismo paciente y profesional", example = "120")
            Long turnoId,
            @Schema(example = "2026-11-20") @NotNull(message = "Completá la fecha de atención") LocalDate fechaAtencion,
            @Schema(description = "FDI: 11 a 18, 21 a 28, 31 a 38, 41 a 48 o general", example = "36")
            @NotBlank(message = "Elegí la pieza dental") @Size(max = 10, message = "Pieza dental inválida")
            String piezaDental,
            @Schema(example = "Caries oclusal") @NotBlank(message = "Completá el diagnóstico")
            @Size(max = 2000, message = "Hasta 2000 caracteres") String diagnostico,
            @Schema(example = "Restauración con resina compuesta") @NotBlank(message = "Completá el tratamiento")
            @Size(max = 2000, message = "Hasta 2000 caracteres") String tratamientoRealizado,
            @Size(max = 2000, message = "Hasta 2000 caracteres") String indicacionesPostoperatorias,
            @Size(max = 2000, message = "Hasta 2000 caracteres") String observaciones) {

        ContenidoDeEvolucion contenido() {
            return new ContenidoDeEvolucion(turnoId, fechaAtencion, piezaDental, diagnostico, tratamientoRealizado,
                    indicacionesPostoperatorias, observaciones);
        }

        @Override
        public String toString() {
            return "SolicitudDeEvolucion[turnoId=" + turnoId + ", fechaAtencion=" + fechaAtencion + "]";
        }
    }
}
