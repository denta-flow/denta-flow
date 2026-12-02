package ar.dentaflow.dominio.historiaclinica;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Pieza dental en nomenclatura FDI (C-28, design D1): las 32 piezas permanentes (cuadrantes 1 a 4, piezas 1 a 8) o
 * {@code general} para una atención de la arcada completa.
 */
public final class PiezaDental {

    public static final String GENERAL = "general";

    private static final List<String> CODIGOS;

    static {
        List<String> codigos = new ArrayList<>();
        for (int cuadrante = 1; cuadrante <= 4; cuadrante++) {
            for (int pieza = 1; pieza <= 8; pieza++) {
                codigos.add(Integer.toString(cuadrante * 10 + pieza));
            }
        }
        codigos.add(GENERAL);
        CODIGOS = Collections.unmodifiableList(codigos);
    }

    private PiezaDental() {
    }

    /** Códigos válidos en orden: 11 a 18, 21 a 28, 31 a 38, 41 a 48 y {@code general}. */
    public static List<String> codigos() {
        return CODIGOS;
    }

    public static boolean esValida(String codigo) {
        return codigo != null && CODIGOS.contains(codigo.strip());
    }
}
