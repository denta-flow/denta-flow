package ar.dentaflow.aplicacion.pacientes;

import ar.dentaflow.dominio.turnos.EstadoTurno;
import java.util.List;
import java.util.Map;

/**
 * Puerto de lectura de pacientes para el panel (C-27, design D4). Solo lee: la escritura de turnos sigue siendo
 * exclusiva de {@code ServicioDeTurnos} (RN-GL-02). Excluye a los pacientes anonimizados. Un {@code profesionalId} no
 * nulo limita los resultados a los turnos de ese profesional.
 */
public interface LecturaDePacientes {

    /** Página de pacientes que coinciden, ordenada por apellido, nombre e id. */
    List<FilaDePaciente> buscar(CriterioDePacientes criterio);

    /** Total de pacientes que coinciden con el criterio. */
    long contar(CriterioDePacientes criterio);

    /** Indicadores de la sección (C-29) con el alcance del profesional, si se indica. */
    IndicadoresDePacientes indicadores(Long profesionalId);

    /** El paciente existe, no está anonimizado y, si se indica, tiene al menos un turno con ese profesional. */
    boolean esVisible(long pacienteId, Long profesionalId);

    /** Cantidad de turnos del paciente por estado. */
    Map<EstadoTurno, Long> contarPorEstado(long pacienteId, Long profesionalId);

    /** Turnos del paciente del más reciente al más antiguo. */
    List<TurnoDelHistorial> historial(long pacienteId, Long profesionalId);
}
