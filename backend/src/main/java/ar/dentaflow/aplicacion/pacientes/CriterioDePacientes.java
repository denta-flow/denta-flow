package ar.dentaflow.aplicacion.pacientes;

/**
 * Criterio de la búsqueda de pacientes del panel (C-27, design D1). {@code patron} ya viene en minúsculas, con
 * {@code %}, {@code _} y {@code !} escapados con {@code !} y rodeado de {@code %}; {@code prefijoDni} son solo dígitos
 * seguidos de {@code %}. Cualquiera de los dos puede ser {@code null}. {@code profesionalId} no nulo limita la búsqueda
 * y los contadores a los turnos de ese profesional (rol profesional, design D3). {@code filtro} (C-29) limita a los
 * pacientes con turnos o con ausencias, dentro de ese alcance.
 */
public record CriterioDePacientes(String patron, String prefijoDni, Long profesionalId, int pagina, int tamano,
        FiltroDePacientes filtro) {

    public CriterioDePacientes {
        filtro = filtro == null ? FiltroDePacientes.TODOS : filtro;
    }

    public CriterioDePacientes(String patron, String prefijoDni, Long profesionalId, int pagina, int tamano) {
        this(patron, prefijoDni, profesionalId, pagina, tamano, FiltroDePacientes.TODOS);
    }

    /** Evita imprimir el texto buscado (puede ser un DNI o un email) en logs o mensajes de error. */
    @Override
    public String toString() {
        return "CriterioDePacientes[...]";
    }
}
