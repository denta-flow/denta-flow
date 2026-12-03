package ar.dentaflow.aplicacion.pacientes;

/**
 * Indicadores de la sección Pacientes (C-29, design D7): pacientes no anonimizados, cuántos tienen algún turno y
 * cuántos alguna ausencia. Respetan el alcance del rol, pero no el texto buscado ni el filtro.
 */
public record IndicadoresDePacientes(long total, long conTurnos, long conAusencias) {
}
