package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.aplicacion.configuracion.ParametrosDelConsultorio;
import ar.dentaflow.dominio.comun.RecursoNoEncontradoException;
import ar.dentaflow.dominio.disponibilidad.HorarioAtencionRepositorio;
import ar.dentaflow.dominio.disponibilidad.ResumenDeHorarios;
import ar.dentaflow.dominio.pacientes.Paciente;
import ar.dentaflow.dominio.recursos.Prestacion;
import ar.dentaflow.dominio.recursos.PrestacionRepositorio;
import ar.dentaflow.dominio.recursos.Profesional;
import ar.dentaflow.dominio.recursos.ProfesionalRepositorio;
import ar.dentaflow.dominio.turnos.Turno;
import java.time.Duration;
import java.time.Instant;
import org.springframework.stereotype.Component;

/** Reúne los datos que comparten los correos del turno (C-30, design D11). Se usa dentro de una transacción. */
@Component
public class LectorDeDatosDelEmail {

    private final PrestacionRepositorio prestaciones;
    private final ProfesionalRepositorio profesionales;
    private final HorarioAtencionRepositorio horarios;
    private final ParametrosDelConsultorio parametros;
    private final EnlacesDeTurno enlacesDeTurno;
    private final PropiedadesEnlaces enlaces;
    private final PropiedadesConsultorio consultorio;

    public LectorDeDatosDelEmail(PrestacionRepositorio prestaciones, ProfesionalRepositorio profesionales,
            HorarioAtencionRepositorio horarios, ParametrosDelConsultorio parametros, EnlacesDeTurno enlacesDeTurno,
            PropiedadesEnlaces enlaces, PropiedadesConsultorio consultorio) {
        this.prestaciones = prestaciones;
        this.profesionales = profesionales;
        this.horarios = horarios;
        this.parametros = parametros;
        this.enlacesDeTurno = enlacesDeTurno;
        this.enlaces = enlaces;
        this.consultorio = consultorio;
    }

    /** Datos del turno como está guardado. */
    public DatosDelEmail delTurno(Turno turno, Paciente paciente) {
        return delTurno(turno, paciente, turno.getInicio(), turno.getFin(), turno.getProfesionalId());
    }

    /** Datos del turno con el horario y el profesional de un cambio en particular. */
    public DatosDelEmail delTurno(Turno turno, Paciente paciente, Instant inicio, Instant fin, long profesionalId) {
        Prestacion prestacion = prestaciones.buscarPorId(turno.getPrestacionId())
                .orElseThrow(() -> new RecursoNoEncontradoException("La prestación del turno no existe"));
        Profesional profesional = profesionales.buscarPorId(profesionalId)
                .orElseThrow(() -> new RecursoNoEncontradoException("El profesional del turno no existe"));
        return new DatosDelEmail(paciente.getEmail(), paciente.getNombre(), inicio,
                (int) Duration.between(inicio, fin).toMinutes(), prestacion.getNombre(),
                NombresParaElPaciente.de(profesional), enlacesDeTurno.todos(turno), delConsultorio());
    }

    public DatosDelConsultorio delConsultorio() {
        return new DatosDelConsultorio(ResumenDeHorarios.describir(horarios.listarDeProfesionalesActivos()),
                parametros.anticipacionMinima(), parametros.contactoConsultorio(), consultorio.enlaceDeWhatsapp(),
                enlaces.reservar());
    }
}
