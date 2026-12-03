package ar.dentaflow.aplicacion.turnos;

/** El paciente confirmó su asistencia desde el enlace: el turno pasó a {@code confirmado} (C-30). Sin datos personales. */
public record TurnoConfirmadoPorPacienteEvent(long turnoId) {
}
