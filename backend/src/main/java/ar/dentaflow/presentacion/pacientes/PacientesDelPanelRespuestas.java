package ar.dentaflow.presentacion.pacientes;

import ar.dentaflow.aplicacion.pacientes.FichaDePaciente;
import ar.dentaflow.aplicacion.pacientes.FilaDePaciente;
import ar.dentaflow.aplicacion.pacientes.IndicadoresDePacientes;
import ar.dentaflow.aplicacion.pacientes.PaginaDePacientes;
import ar.dentaflow.aplicacion.pacientes.ResumenDeAsistencia;
import ar.dentaflow.aplicacion.pacientes.TurnoDelHistorial;
import ar.dentaflow.dominio.pacientes.Paciente;
import java.time.Instant;
import java.util.List;

/** Respuestas de la sección Pacientes del panel (C-27). Ninguna incluye tokens ni auditoría. */
public final class PacientesDelPanelRespuestas {

    private PacientesDelPanelRespuestas() {
    }

    public record PaginaRespuesta(List<FilaRespuesta> pacientes, long total, int pagina, int tamano,
            IndicadoresRespuesta indicadores) {

        static PaginaRespuesta de(PaginaDePacientes pagina) {
            return new PaginaRespuesta(pagina.pacientes().stream().map(FilaRespuesta::de).toList(), pagina.total(),
                    pagina.pagina(), pagina.tamano(), IndicadoresRespuesta.de(pagina.indicadores()));
        }
    }

    /** C-29 (design D7): totales de la sección con el alcance del rol; no dependen del texto ni del filtro. */
    public record IndicadoresRespuesta(long total, long conTurnos, long conAusencias) {

        static IndicadoresRespuesta de(IndicadoresDePacientes indicadores) {
            return new IndicadoresRespuesta(indicadores.total(), indicadores.conTurnos(), indicadores.conAusencias());
        }
    }

    public record FilaRespuesta(Long id, String dni, String nombre, String apellido, String telefono, String email,
            long turnos, long ausencias) {

        /** C-29: fila de un paciente recién dado de alta, todavía sin turnos. */
        static FilaRespuesta nueva(Paciente paciente) {
            return new FilaRespuesta(paciente.getId(), paciente.getDni(), paciente.getNombre(), paciente.getApellido(),
                    paciente.getTelefono(), paciente.getEmail(), 0, 0);
        }

        static FilaRespuesta de(FilaDePaciente fila) {
            return new FilaRespuesta(fila.id(), fila.dni(), fila.nombre(), fila.apellido(), fila.telefono(),
                    fila.email(), fila.turnos(), fila.ausencias());
        }

        @Override
        public String toString() {
            return "FilaRespuesta[id=" + id + "]";
        }
    }

    public record ResumenRespuesta(long asistidos, long pendientes, long cancelados, long ausencias, long total) {

        static ResumenRespuesta de(ResumenDeAsistencia resumen) {
            return new ResumenRespuesta(resumen.asistidos(), resumen.pendientes(), resumen.cancelados(),
                    resumen.ausencias(), resumen.total());
        }
    }

    public record FichaRespuesta(Long id, String dni, String nombre, String apellido, String telefono, String email,
            ResumenRespuesta resumen) {

        static FichaRespuesta de(FichaDePaciente ficha) {
            Paciente p = ficha.paciente();
            return new FichaRespuesta(p.getId(), p.getDni(), p.getNombre(), p.getApellido(), p.getTelefono(),
                    p.getEmail(), ResumenRespuesta.de(ficha.resumen()));
        }

        @Override
        public String toString() {
            return "FichaRespuesta[id=" + id + "]";
        }
    }

    public record Referencia(Long id, String nombre) {
    }

    public record ProfesionalDelTurno(Long id, String nombre, String apellido) {
    }

    public record TurnoRespuesta(Long id, Instant inicio, Instant fin, String estado, boolean esSobreturno,
            Referencia prestacion, ProfesionalDelTurno profesional, Referencia sillon) {

        static TurnoRespuesta de(TurnoDelHistorial turno) {
            return new TurnoRespuesta(turno.id(), turno.inicio(), turno.fin(), turno.estado().codigo(),
                    turno.esSobreturno(), new Referencia(turno.prestacionId(), turno.prestacionNombre()),
                    new ProfesionalDelTurno(turno.profesionalId(), turno.profesionalNombre(),
                            turno.profesionalApellido()),
                    new Referencia(turno.sillonId(), turno.sillonNombre()));
        }
    }
}
