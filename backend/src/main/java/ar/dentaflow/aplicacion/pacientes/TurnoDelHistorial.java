package ar.dentaflow.aplicacion.pacientes;

import ar.dentaflow.dominio.turnos.EstadoTurno;
import java.time.Instant;

/**
 * Turno de la cronología de un paciente (C-27, design D4). Proyección de solo lectura: nunca trae el token de acceso
 * ni datos de contacto.
 */
public record TurnoDelHistorial(Long id, Instant inicio, Instant fin, EstadoTurno estado, boolean esSobreturno,
        Long prestacionId, String prestacionNombre, Long profesionalId, String profesionalNombre,
        String profesionalApellido, Long sillonId, String sillonNombre) {
}
