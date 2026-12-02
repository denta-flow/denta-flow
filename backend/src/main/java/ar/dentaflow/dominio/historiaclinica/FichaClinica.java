package ar.dentaflow.dominio.historiaclinica;

import ar.dentaflow.dominio.comun.ValidacionDeDominioException;
import java.time.Instant;

/**
 * Antecedentes clínicos y alertas médicas del paciente (C-28; spec historia-clinica). Una por paciente; al actualizarla,
 * {@link #actualizar} devuelve la versión anterior para guardarla (Ley 26.529, design D2).
 */
public class FichaClinica {

    private Long pacienteId;
    private String alergias;
    private String medicacionActual;
    private String antecedentesMedicos;
    private String observacionesGenerales;
    private Long actualizadoPorProfesionalId;
    private Instant actualizadoEn;

    protected FichaClinica() {
    }

    public static FichaClinica nueva(Long pacienteId, ContenidoDeFicha contenido, Long profesionalId, Instant ahora) {
        if (pacienteId == null) {
            throw new ValidacionDeDominioException("Faltan datos obligatorios de los antecedentes");
        }
        FichaClinica ficha = new FichaClinica();
        ficha.pacienteId = pacienteId;
        ficha.aplicar(contenido, profesionalId, ahora);
        return ficha;
    }

    /** Reemplaza los antecedentes y devuelve la versión anterior, para guardarla antes de actualizar. */
    public VersionDeFichaClinica actualizar(ContenidoDeFicha contenido, Long profesionalId, Instant ahora) {
        VersionDeFichaClinica anterior = VersionDeFichaClinica.de(this, ahora);
        aplicar(contenido, profesionalId, ahora);
        return anterior;
    }

    public boolean tieneAlergias() {
        return alergias != null;
    }

    private void aplicar(ContenidoDeFicha contenido, Long profesionalId, Instant ahora) {
        if (contenido == null || profesionalId == null || ahora == null) {
            throw new ValidacionDeDominioException("Faltan datos obligatorios de los antecedentes");
        }
        alergias = contenido.alergias();
        medicacionActual = contenido.medicacionActual();
        antecedentesMedicos = contenido.antecedentesMedicos();
        observacionesGenerales = contenido.observacionesGenerales();
        actualizadoPorProfesionalId = profesionalId;
        actualizadoEn = ahora;
    }

    public Long getPacienteId() {
        return pacienteId;
    }

    public String getAlergias() {
        return alergias;
    }

    public String getMedicacionActual() {
        return medicacionActual;
    }

    public String getAntecedentesMedicos() {
        return antecedentesMedicos;
    }

    public String getObservacionesGenerales() {
        return observacionesGenerales;
    }

    public Long getActualizadoPorProfesionalId() {
        return actualizadoPorProfesionalId;
    }

    public Instant getActualizadoEn() {
        return actualizadoEn;
    }
}
