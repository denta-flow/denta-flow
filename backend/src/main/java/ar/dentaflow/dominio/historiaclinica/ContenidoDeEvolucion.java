package ar.dentaflow.dominio.historiaclinica;

import ar.dentaflow.dominio.comun.ValidacionDeDominioException;
import java.time.LocalDate;

/**
 * Contenido de una evolución clínica (C-28; spec historia-clinica "Registro de evoluciones"), validado y normalizado:
 * fecha de atención, pieza FDI, diagnóstico y tratamiento obligatorios; indicaciones y observaciones opcionales.
 *
 * @param turnoId turno atendido al que se vincula, o {@code null}
 */
public record ContenidoDeEvolucion(
        Long turnoId,
        LocalDate fechaAtencion,
        String piezaDental,
        String diagnostico,
        String tratamientoRealizado,
        String indicacionesPostoperatorias,
        String observaciones) {

    public ContenidoDeEvolucion {
        if (fechaAtencion == null) {
            throw new ValidacionDeDominioException("Completá la fecha de atención");
        }
        if (!PiezaDental.esValida(piezaDental)) {
            throw new ValidacionDeDominioException("Elegí una pieza dental FDI (11 a 48) o General");
        }
        piezaDental = piezaDental.strip();
        diagnostico = TextoClinico.obligatorio(diagnostico, "diagnóstico", TextoClinico.LARGO);
        tratamientoRealizado = TextoClinico.obligatorio(tratamientoRealizado, "tratamiento realizado",
                TextoClinico.LARGO);
        indicacionesPostoperatorias = TextoClinico.opcional(indicacionesPostoperatorias,
                "indicaciones postoperatorias", TextoClinico.LARGO);
        observaciones = TextoClinico.opcional(observaciones, "comentarios clínicos", TextoClinico.LARGO);
    }

    /** Evita volcar el contenido clínico en un log por accidente. */
    @Override
    public String toString() {
        return "ContenidoDeEvolucion[turnoId=" + turnoId + ", fechaAtencion=" + fechaAtencion + ", piezaDental="
                + piezaDental + "]";
    }
}
