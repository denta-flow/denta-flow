package ar.dentaflow.aplicacion.historiaclinica;

import java.time.Instant;

/** Turno {@code asistio} del profesional con el paciente, para vincularlo a una evolución (C-28, design D5). */
public record TurnoAtendido(long id, Instant inicio, String prestacion) {
}
