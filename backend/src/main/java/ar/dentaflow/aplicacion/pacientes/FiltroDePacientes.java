package ar.dentaflow.aplicacion.pacientes;

import ar.dentaflow.dominio.comun.ValidacionDeDominioException;
import java.util.Arrays;

/**
 * Filtro rápido de la sección Pacientes (C-29, design D7): todos, los que tienen al menos un turno o los que tienen al
 * menos una ausencia, siempre dentro del alcance del rol. El código es el que viaja en la API.
 */
public enum FiltroDePacientes {

    TODOS("todos"),
    CON_TURNOS("con_turnos"),
    CON_AUSENCIAS("con_ausencias");

    private final String codigo;

    FiltroDePacientes(String codigo) {
        this.codigo = codigo;
    }

    public String codigo() {
        return codigo;
    }

    /** {@code null} o vacío es {@link #TODOS}. */
    public static FiltroDePacientes desdeCodigo(String codigo) {
        if (codigo == null || codigo.isBlank()) {
            return TODOS;
        }
        return Arrays.stream(values())
                .filter(filtro -> filtro.codigo.equals(codigo))
                .findFirst()
                .orElseThrow(() -> new ValidacionDeDominioException("Filtro de pacientes desconocido"));
    }
}
