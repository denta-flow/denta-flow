package ar.dentaflow.dominio.historiaclinica;

import ar.dentaflow.dominio.comun.ValidacionDeDominioException;

/**
 * Validación de los textos de la historia clínica. Los mensajes nombran el campo y el máximo, pero nunca repiten el
 * texto recibido (dato de salud, Ley 25.326 y Ley 26.529).
 */
final class TextoClinico {

    static final int CORTO = 1000;
    static final int LARGO = 2000;

    private TextoClinico() {
    }

    static String obligatorio(String texto, String campo, int maximo) {
        if (texto == null || texto.isBlank()) {
            throw new ValidacionDeDominioException("Completá el campo " + campo);
        }
        return acotado(texto.strip(), campo, maximo);
    }

    static String opcional(String texto, String campo, int maximo) {
        if (texto == null || texto.isBlank()) {
            return null;
        }
        return acotado(texto.strip(), campo, maximo);
    }

    private static String acotado(String texto, String campo, int maximo) {
        if (texto.length() > maximo) {
            throw new ValidacionDeDominioException("El campo " + campo + " admite hasta " + maximo + " caracteres");
        }
        return texto;
    }
}
