package ar.dentaflow.dominio.historiaclinica;

import java.time.Instant;
import java.time.LocalDate;

/**
 * Contenido anterior de una evolución, guardado antes de cada edición (C-28, design D2). Solo inserción: la historia
 * clínica queda íntegra e inalterable (Ley 26.529).
 */
public class VersionDeEvolucion {

    private Long id;
    private Long evolucionId;
    private Long turnoId;
    private LocalDate fechaAtencion;
    private String piezaDental;
    private String diagnostico;
    private String tratamientoRealizado;
    private String indicacionesPostoperatorias;
    private String observaciones;
    private Instant escritoEn;
    private Instant reemplazadoEn;

    protected VersionDeEvolucion() {
    }

    static VersionDeEvolucion de(EvolucionClinica evolucion, Instant reemplazadoEn) {
        VersionDeEvolucion version = new VersionDeEvolucion();
        version.evolucionId = evolucion.getId();
        version.turnoId = evolucion.getTurnoId();
        version.fechaAtencion = evolucion.getFechaAtencion();
        version.piezaDental = evolucion.getPiezaDental();
        version.diagnostico = evolucion.getDiagnostico();
        version.tratamientoRealizado = evolucion.getTratamientoRealizado();
        version.indicacionesPostoperatorias = evolucion.getIndicacionesPostoperatorias();
        version.observaciones = evolucion.getObservaciones();
        version.escritoEn = evolucion.getActualizadoEn();
        version.reemplazadoEn = reemplazadoEn;
        return version;
    }

    public Long getId() {
        return id;
    }

    public Long getEvolucionId() {
        return evolucionId;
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

    public Instant getEscritoEn() {
        return escritoEn;
    }

    public Instant getReemplazadoEn() {
        return reemplazadoEn;
    }
}
