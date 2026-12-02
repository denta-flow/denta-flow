package ar.dentaflow.dominio.historiaclinica;

import ar.dentaflow.dominio.comun.ValidacionDeDominioException;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Evolución clínica odontológica (C-28; spec historia-clinica). Una fila por atención, escrita por un profesional. Nunca
 * se borra; al editarla, {@link #editar} devuelve la versión anterior para guardarla (Ley 26.529, design D2).
 */
public class EvolucionClinica {

    private Long id;
    private Long pacienteId;
    private Long profesionalId;
    private Long turnoId;
    private LocalDate fechaAtencion;
    private String piezaDental;
    private String diagnostico;
    private String tratamientoRealizado;
    private String indicacionesPostoperatorias;
    private String observaciones;
    private Instant creadoEn;
    private Instant actualizadoEn;

    protected EvolucionClinica() {
    }

    public static EvolucionClinica nueva(Long pacienteId, Long profesionalId, ContenidoDeEvolucion contenido,
            Instant ahora) {
        if (pacienteId == null || profesionalId == null || contenido == null || ahora == null) {
            throw new ValidacionDeDominioException("Faltan datos obligatorios de la evolución");
        }
        EvolucionClinica evolucion = new EvolucionClinica();
        evolucion.pacienteId = pacienteId;
        evolucion.profesionalId = profesionalId;
        evolucion.aplicar(contenido);
        evolucion.creadoEn = ahora;
        evolucion.actualizadoEn = ahora;
        return evolucion;
    }

    /** Reemplaza el contenido y devuelve la versión anterior, para guardarla antes de actualizar. */
    public VersionDeEvolucion editar(ContenidoDeEvolucion contenido, Instant ahora) {
        if (contenido == null || ahora == null) {
            throw new ValidacionDeDominioException("Faltan datos obligatorios de la evolución");
        }
        VersionDeEvolucion anterior = VersionDeEvolucion.de(this, ahora);
        aplicar(contenido);
        actualizadoEn = ahora;
        return anterior;
    }

    public boolean esDe(long profesional) {
        return profesionalId != null && profesionalId == profesional;
    }

    private void aplicar(ContenidoDeEvolucion contenido) {
        turnoId = contenido.turnoId();
        fechaAtencion = contenido.fechaAtencion();
        piezaDental = contenido.piezaDental();
        diagnostico = contenido.diagnostico();
        tratamientoRealizado = contenido.tratamientoRealizado();
        indicacionesPostoperatorias = contenido.indicacionesPostoperatorias();
        observaciones = contenido.observaciones();
    }

    public Long getId() {
        return id;
    }

    public Long getPacienteId() {
        return pacienteId;
    }

    public Long getProfesionalId() {
        return profesionalId;
    }

    public Long getTurnoId() {
        return turnoId;
    }

    public LocalDate getFechaAtencion() {
        return fechaAtencion;
    }

    public String getPiezaDental() {
        return piezaDental;
    }

    public String getDiagnostico() {
        return diagnostico;
    }

    public String getTratamientoRealizado() {
        return tratamientoRealizado;
    }

    public String getIndicacionesPostoperatorias() {
        return indicacionesPostoperatorias;
    }

    public String getObservaciones() {
        return observaciones;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }

    public Instant getActualizadoEn() {
        return actualizadoEn;
    }
}
