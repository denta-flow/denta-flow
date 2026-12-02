package ar.dentaflow.infraestructura.persistencia.historiaclinica;

import ar.dentaflow.aplicacion.historiaclinica.LecturaDeHistoriaClinica;
import ar.dentaflow.aplicacion.historiaclinica.NombreDeProfesional;
import ar.dentaflow.aplicacion.historiaclinica.TurnoAtendido;
import ar.dentaflow.dominio.turnos.EstadoTurno;
import jakarta.persistence.EntityManager;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Repository;

/** Lecturas JPQL de apoyo de la historia clínica (C-28). Solo consultas: no escribe turnos (RN-GL-02). */
@Repository
public class LecturaDeHistoriaClinicaJpa implements LecturaDeHistoriaClinica {

    private final EntityManager em;

    public LecturaDeHistoriaClinicaJpa(EntityManager em) {
        this.em = em;
    }

    @Override
    public boolean atendio(long pacienteId, long profesionalId) {
        return em.createQuery("select count(t) from Turno t where t.pacienteId = :pacienteId "
                        + "and t.profesionalId = :profesionalId and t.estado = :asistio", Long.class)
                .setParameter("pacienteId", pacienteId)
                .setParameter("profesionalId", profesionalId)
                .setParameter("asistio", EstadoTurno.ASISTIO)
                .getSingleResult() > 0;
    }

    @Override
    public List<TurnoAtendido> turnosAtendidos(long pacienteId, long profesionalId) {
        return em.createQuery("select new ar.dentaflow.aplicacion.historiaclinica.TurnoAtendido("
                        + "t.id, t.inicio, pe.nombre) from Turno t join Prestacion pe on pe.id = t.prestacionId "
                        + "where t.pacienteId = :pacienteId and t.profesionalId = :profesionalId "
                        + "and t.estado = :asistio order by t.inicio desc, t.id desc", TurnoAtendido.class)
                .setParameter("pacienteId", pacienteId)
                .setParameter("profesionalId", profesionalId)
                .setParameter("asistio", EstadoTurno.ASISTIO)
                .getResultList();
    }

    @Override
    public Optional<Instant> inicioDeTurnoAtendido(long turnoId, long pacienteId, long profesionalId) {
        return em.createQuery("select t.inicio from Turno t where t.id = :turnoId and t.pacienteId = :pacienteId "
                        + "and t.profesionalId = :profesionalId and t.estado = :asistio", Instant.class)
                .setParameter("turnoId", turnoId)
                .setParameter("pacienteId", pacienteId)
                .setParameter("profesionalId", profesionalId)
                .setParameter("asistio", EstadoTurno.ASISTIO)
                .getResultStream()
                .findFirst();
    }

    @Override
    public Map<Long, NombreDeProfesional> profesionales(Collection<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return em.createQuery("select new ar.dentaflow.aplicacion.historiaclinica.NombreDeProfesional("
                        + "p.id, p.nombre, p.apellido) from Profesional p where p.id in :ids", NombreDeProfesional.class)
                .setParameter("ids", ids)
                .getResultStream()
                .collect(Collectors.toMap(NombreDeProfesional::id, Function.identity()));
    }
}
