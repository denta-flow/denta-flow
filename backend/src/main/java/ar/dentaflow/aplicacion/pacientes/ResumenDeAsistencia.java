package ar.dentaflow.aplicacion.pacientes;

/**
 * Resumen de los turnos de un paciente (C-27, spec panel-pacientes "Ficha con resumen de asistencia"): pendientes
 * suma {@code pendiente} y {@code confirmado}; ausencias suma {@code ausente} y {@code ausente_con_aviso}.
 */
public record ResumenDeAsistencia(long asistidos, long pendientes, long cancelados, long ausencias) {

    public long total() {
        return asistidos + pendientes + cancelados + ausencias;
    }
}
