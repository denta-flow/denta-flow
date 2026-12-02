package ar.dentaflow.presentacion.historiaclinica;

import ar.dentaflow.aplicacion.historiaclinica.NombreDeProfesional;
import ar.dentaflow.aplicacion.historiaclinica.TurnoAtendido;
import ar.dentaflow.aplicacion.historiaclinica.VistasDeHistoriaClinica.Antecedentes;
import ar.dentaflow.aplicacion.historiaclinica.VistasDeHistoriaClinica.Evolucion;
import ar.dentaflow.aplicacion.historiaclinica.VistasDeHistoriaClinica.HistoriaClinica;
import ar.dentaflow.dominio.historiaclinica.EvolucionClinica;
import ar.dentaflow.dominio.historiaclinica.FichaClinica;
import ar.dentaflow.dominio.historiaclinica.VersionDeEvolucion;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** Respuestas de la historia clínica (C-28; spec historia-clinica). Nunca exponen entidades JPA. */
public final class HistoriaClinicaRespuestas {

    private HistoriaClinicaRespuestas() {
    }

    public record ProfesionalRespuesta(long id, String nombre, String apellido) {

        static ProfesionalRespuesta de(NombreDeProfesional nombre) {
            return nombre == null ? null : new ProfesionalRespuesta(nombre.id(), nombre.nombre(), nombre.apellido());
        }
    }

    public record AntecedentesRespuesta(String alergias, String medicacionActual, String antecedentesMedicos,
            String observacionesGenerales, Instant actualizadoEn, ProfesionalRespuesta actualizadoPor) {

        static AntecedentesRespuesta de(Antecedentes antecedentes) {
            FichaClinica ficha = antecedentes.ficha();
            return new AntecedentesRespuesta(ficha.getAlergias(), ficha.getMedicacionActual(),
                    ficha.getAntecedentesMedicos(), ficha.getObservacionesGenerales(), ficha.getActualizadoEn(),
                    ProfesionalRespuesta.de(antecedentes.actualizadoPor()));
        }
    }

    public record EvolucionRespuesta(long id, LocalDate fechaAtencion, String piezaDental, String diagnostico,
            String tratamientoRealizado, String indicacionesPostoperatorias, String observaciones, Long turnoId,
            ProfesionalRespuesta profesional, Instant creadoEn, Instant actualizadoEn, boolean editada, long versiones,
            boolean puedeEditar) {

        static EvolucionRespuesta de(Evolucion vista) {
            EvolucionClinica e = vista.evolucion();
            return new EvolucionRespuesta(e.getId(), e.getFechaAtencion(), e.getPiezaDental(), e.getDiagnostico(),
                    e.getTratamientoRealizado(), e.getIndicacionesPostoperatorias(), e.getObservaciones(),
                    e.getTurnoId(), ProfesionalRespuesta.de(vista.profesional()), e.getCreadoEn(), e.getActualizadoEn(),
                    vista.editada(), vista.versiones(), vista.puedeEditar());
        }
    }

    public record TurnoAtendidoRespuesta(long id, Instant inicio, String prestacion) {

        static TurnoAtendidoRespuesta de(TurnoAtendido turno) {
            return new TurnoAtendidoRespuesta(turno.id(), turno.inicio(), turno.prestacion());
        }
    }

    public record HistoriaRespuesta(AntecedentesRespuesta antecedentes, boolean puedeEscribir,
            List<EvolucionRespuesta> evoluciones, List<TurnoAtendidoRespuesta> turnosAtendidos) {

        static HistoriaRespuesta de(HistoriaClinica historia) {
            return new HistoriaRespuesta(
                    historia.antecedentes() == null ? null : AntecedentesRespuesta.de(historia.antecedentes()),
                    historia.puedeEscribir(),
                    historia.evoluciones().stream().map(EvolucionRespuesta::de).toList(),
                    historia.turnosAtendidos().stream().map(TurnoAtendidoRespuesta::de).toList());
        }
    }

    public record VersionRespuesta(LocalDate fechaAtencion, String piezaDental, String diagnostico,
            String tratamientoRealizado, String indicacionesPostoperatorias, String observaciones, Long turnoId,
            Instant escritoEn, Instant reemplazadoEn) {

        static VersionRespuesta de(VersionDeEvolucion v) {
            return new VersionRespuesta(v.getFechaAtencion(), v.getPiezaDental(), v.getDiagnostico(),
                    v.getTratamientoRealizado(), v.getIndicacionesPostoperatorias(), v.getObservaciones(),
                    v.getTurnoId(), v.getEscritoEn(), v.getReemplazadoEn());
        }
    }
}
