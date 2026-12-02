package ar.dentaflow.aplicacion.historiaclinica;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Lecturas de apoyo de la historia clínica (C-28, design D3 y D5): turnos atendidos y nombres de profesionales. Solo
 * leen turnos; nunca los escriben (RN-GL-02).
 */
public interface LecturaDeHistoriaClinica {

    /** {@code true} si el profesional tiene al menos un turno {@code asistio} con el paciente. */
    boolean atendio(long pacienteId, long profesionalId);

    /** Turnos {@code asistio} del profesional con el paciente, del más reciente al más antiguo. */
    List<TurnoAtendido> turnosAtendidos(long pacienteId, long profesionalId);

    /** Inicio del turno si es {@code asistio}, del paciente y del profesional; vacío en otro caso. */
    Optional<Instant> inicioDeTurnoAtendido(long turnoId, long pacienteId, long profesionalId);

    Map<Long, NombreDeProfesional> profesionales(Collection<Long> ids);
}
