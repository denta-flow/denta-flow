package ar.dentaflow.dominio.historiaclinica;

import java.util.List;
import java.util.Optional;

/**
 * Puerto de persistencia de la historia clínica (C-28). Las versiones solo se insertan y nada se borra (Ley 26.529).
 */
public interface HistoriaClinicaRepositorio {

    Optional<FichaClinica> fichaDe(long pacienteId);

    FichaClinica guardar(FichaClinica ficha);

    void guardarVersion(VersionDeFichaClinica version);

    /** Evoluciones del paciente, de la atención más reciente a la más antigua. */
    List<EvolucionClinica> evolucionesDe(long pacienteId);

    Optional<EvolucionClinica> evolucion(long evolucionId);

    EvolucionClinica guardar(EvolucionClinica evolucion);

    void guardarVersion(VersionDeEvolucion version);

    /** Versiones anteriores de la evolución, de la más reciente a la más antigua. */
    List<VersionDeEvolucion> versionesDe(long evolucionId);

    /** Cantidad de versiones anteriores por evolución del paciente (las que no tienen, no aparecen). */
    java.util.Map<Long, Long> cantidadDeVersiones(long pacienteId);
}
