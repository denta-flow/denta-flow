package ar.dentaflow.infraestructura.persistencia.turnos;

import ar.dentaflow.aplicacion.disponibilidad.TurnoAfectado;
import ar.dentaflow.aplicacion.disponibilidad.TurnosAfectadosPorBloqueo;
import ar.dentaflow.dominio.disponibilidad.Bloqueo;
import ar.dentaflow.dominio.turnos.EstadoTurno;
import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * Implementación de {@link TurnosAfectadosPorBloqueo} sobre la tabla {@code turno} (DD-12, PA-11). Informa los
 * turnos {@code pendiente} o {@code confirmado} (sobreturnos incluidos) que se superponen con
 * {@code [inicio, fin)} del bloqueo en su ámbito: el profesional, el sillón o todo el consultorio. Solo lee y
 * devuelve ids e instantes, sin datos personales del paciente (Ley 25.326); nunca cancela ni mueve turnos.
 */
@Component
public class TurnosAfectadosPorBloqueoJpa implements TurnosAfectadosPorBloqueo {

    /** Los turnos ya cancelados o con asistencia registrada no tienen nada que avisar. */
    static final List<EstadoTurno> ESTADOS_ACTIVOS = List.of(EstadoTurno.PENDIENTE, EstadoTurno.CONFIRMADO);

    private static final String CONSULTA = "select new ar.dentaflow.aplicacion.disponibilidad.TurnoAfectado("
            + "t.id, t.inicio, t.fin, t.profesionalId, t.sillonId) from Turno t "
            + "where t.estado in :estados and t.inicio < :fin and t.fin > :inicio";

    private static final String ORDEN = " order by t.inicio, t.id";

    private final EntityManager em;

    public TurnosAfectadosPorBloqueoJpa(EntityManager em) {
        this.em = em;
    }

    @Override
    public List<TurnoAfectado> listar(Bloqueo bloqueo) {
        TypedQuery<TurnoAfectado> consulta = switch (bloqueo.getAmbito()) {
            case PROFESIONAL -> em.createQuery(CONSULTA + " and t.profesionalId = :recurso" + ORDEN, TurnoAfectado.class)
                    .setParameter("recurso", bloqueo.getProfesionalId());
            case SILLON -> em.createQuery(CONSULTA + " and t.sillonId = :recurso" + ORDEN, TurnoAfectado.class)
                    .setParameter("recurso", bloqueo.getSillonId());
            case CONSULTORIO -> em.createQuery(CONSULTA + ORDEN, TurnoAfectado.class);
        };
        return consulta.setParameter("estados", ESTADOS_ACTIVOS)
                .setParameter("inicio", bloqueo.getInicio())
                .setParameter("fin", bloqueo.getFin())
                .getResultList();
    }
}
