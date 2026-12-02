package ar.dentaflow.aplicacion.pacientes;

/** Fila de la búsqueda de pacientes (C-27): contacto y contadores de turnos y ausencias según el alcance del rol. */
public record FilaDePaciente(Long id, String dni, String nombre, String apellido, String telefono, String email,
        long turnos, long ausencias) {

    /** Evita imprimir datos personales en logs o mensajes de error. */
    @Override
    public String toString() {
        return "FilaDePaciente[id=" + id + "]";
    }
}
