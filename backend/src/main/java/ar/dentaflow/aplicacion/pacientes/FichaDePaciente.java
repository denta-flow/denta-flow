package ar.dentaflow.aplicacion.pacientes;

import ar.dentaflow.dominio.pacientes.Paciente;

/** Contacto del paciente y resumen de sus turnos, según el alcance del rol (C-27). */
public record FichaDePaciente(Paciente paciente, ResumenDeAsistencia resumen) {
}
