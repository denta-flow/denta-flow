package ar.dentaflow.dominio.historiaclinica;

/**
 * Antecedentes clínicos del paciente (C-28; spec historia-clinica "Antecedentes clínicos"). Todos opcionales: alergias
 * y medicación hasta 1000 caracteres; antecedentes y observaciones hasta 2000. Un texto en blanco queda {@code null}.
 */
public record ContenidoDeFicha(
        String alergias,
        String medicacionActual,
        String antecedentesMedicos,
        String observacionesGenerales) {

    public ContenidoDeFicha {
        alergias = TextoClinico.opcional(alergias, "alergias", TextoClinico.CORTO);
        medicacionActual = TextoClinico.opcional(medicacionActual, "medicación actual", TextoClinico.CORTO);
        antecedentesMedicos = TextoClinico.opcional(antecedentesMedicos, "antecedentes médicos", TextoClinico.LARGO);
        observacionesGenerales = TextoClinico.opcional(observacionesGenerales, "observaciones generales",
                TextoClinico.LARGO);
    }

    /** Evita volcar el contenido clínico en un log por accidente. */
    @Override
    public String toString() {
        return "ContenidoDeFicha[...]";
    }
}
