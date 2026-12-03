package ar.dentaflow.aplicacion.pacientes;

import java.util.List;

/** Una página de la búsqueda de pacientes (C-27) con el total de coincidencias y, desde C-29, los indicadores. */
public record PaginaDePacientes(List<FilaDePaciente> pacientes, long total, int pagina, int tamano,
        IndicadoresDePacientes indicadores) {
}
