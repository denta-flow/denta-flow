package ar.dentaflow.aplicacion.historiaclinica;

import ar.dentaflow.dominio.historiaclinica.EvolucionClinica;
import ar.dentaflow.dominio.historiaclinica.FichaClinica;
import java.util.List;

/** Resultados de la historia clínica para la capa de presentación (C-28; spec historia-clinica). */
public final class VistasDeHistoriaClinica {

    private VistasDeHistoriaClinica() {
    }

    /** Historia completa, con lo que el usuario puede hacer. {@code antecedentes} es {@code null} si no hay. */
    public record HistoriaClinica(Antecedentes antecedentes, List<Evolucion> evoluciones, boolean puedeEscribir,
            List<TurnoAtendido> turnosAtendidos) {
    }

    public record Antecedentes(FichaClinica ficha, NombreDeProfesional actualizadoPor) {
    }

    /** Evolución con su autor, la cantidad de versiones anteriores y si el usuario la puede editar. */
    public record Evolucion(EvolucionClinica evolucion, NombreDeProfesional profesional, long versiones,
            boolean puedeEditar) {

        public boolean editada() {
            return versiones > 0;
        }
    }
}
