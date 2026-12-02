package ar.dentaflow.dominio.historiaclinica;

import java.time.Instant;

/** Antecedentes anteriores a una actualización (C-28, design D2). Solo inserción. */
public class VersionDeFichaClinica {

    private Long id;
    private Long pacienteId;
    private String alergias;
    private String medicacionActual;
    private String antecedentesMedicos;
    private String observacionesGenerales;
    private Long escritoPorProfesionalId;
    private Instant escritoEn;
    private Instant reemplazadoEn;

    protected VersionDeFichaClinica() {
    }

    static VersionDeFichaClinica de(FichaClinica ficha, Instant reemplazadoEn) {
        VersionDeFichaClinica version = new VersionDeFichaClinica();
        version.pacienteId = ficha.getPacienteId();
        version.alergias = ficha.getAlergias();
        version.medicacionActual = ficha.getMedicacionActual();
        version.antecedentesMedicos = ficha.getAntecedentesMedicos();
        version.observacionesGenerales = ficha.getObservacionesGenerales();
        version.escritoPorProfesionalId = ficha.getActualizadoPorProfesionalId();
        version.escritoEn = ficha.getActualizadoEn();
        version.reemplazadoEn = reemplazadoEn;
        return version;
    }

    public Long getId() {
        return id;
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

    public Long getEscritoPorProfesionalId() {
        return escritoPorProfesionalId;
    }

    public Instant getEscritoEn() {
        return escritoEn;
    }

    public Instant getReemplazadoEn() {
        return reemplazadoEn;
    }
}
