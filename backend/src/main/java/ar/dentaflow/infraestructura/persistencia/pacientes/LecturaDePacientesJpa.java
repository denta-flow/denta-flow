package ar.dentaflow.infraestructura.persistencia.pacientes;

import ar.dentaflow.aplicacion.pacientes.CriterioDePacientes;
import ar.dentaflow.aplicacion.pacientes.FilaDePaciente;
import ar.dentaflow.aplicacion.pacientes.FiltroDePacientes;
import ar.dentaflow.aplicacion.pacientes.IndicadoresDePacientes;
import ar.dentaflow.aplicacion.pacientes.LecturaDePacientes;
import ar.dentaflow.aplicacion.pacientes.TurnoDelHistorial;
import ar.dentaflow.dominio.turnos.EstadoTurno;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import jakarta.persistence.TypedQuery;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Repository;

/**
 * Lectura de pacientes para el panel con JPQL (C-27, design D4). Proyecta directo a records: nunca devuelve la entidad
 * ni el token de los turnos. Los contadores son subconsultas por fila sobre el índice de turnos por paciente; la
 * búsqueda compara en minúsculas nombre, apellido, nombre completo y email, y el DNI por prefijo. Excluye a los
 * pacientes anonimizados. No escribe turnos (RN-GL-02).
 */
@Repository
class LecturaDePacientesJpa implements LecturaDePacientes {

    private static final List<EstadoTurno> AUSENCIAS = List.of(EstadoTurno.AUSENTE, EstadoTurno.AUSENTE_CON_AVISO);

    private final EntityManager em;

    LecturaDePacientesJpa(EntityManager em) {
        this.em = em;
    }

    @Override
    public List<FilaDePaciente> buscar(CriterioDePacientes criterio) {
        String delProfesional = criterio.profesionalId() == null ? "" : " and t.profesionalId = :profesionalId";
        String jpql = "select new ar.dentaflow.aplicacion.pacientes.FilaDePaciente("
                + "p.id, p.dni, p.nombre, p.apellido, p.telefono, p.email, "
                + "(select count(t) from Turno t where t.pacienteId = p.id" + delProfesional + "), "
                + "(select count(t) from Turno t where t.pacienteId = p.id and t.estado in :ausencias"
                + delProfesional + ")) "
                + "from Paciente p" + condiciones(criterio) + " order by p.apellido, p.nombre, p.id";
        TypedQuery<FilaDePaciente> consulta = em.createQuery(jpql, FilaDePaciente.class)
                .setParameter("ausencias", AUSENCIAS)
                .setFirstResult(criterio.pagina() * criterio.tamano())
                .setMaxResults(criterio.tamano());
        parametros(consulta, criterio);
        return consulta.getResultList();
    }

    @Override
    public long contar(CriterioDePacientes criterio) {
        TypedQuery<Long> consulta = em.createQuery("select count(p) from Paciente p" + condiciones(criterio),
                Long.class);
        parametros(consulta, criterio);
        return consulta.getSingleResult();
    }

    @Override
    public IndicadoresDePacientes indicadores(Long profesionalId) {
        return new IndicadoresDePacientes(
                contar(new CriterioDePacientes(null, null, profesionalId, 0, 1, FiltroDePacientes.TODOS)),
                contar(new CriterioDePacientes(null, null, profesionalId, 0, 1, FiltroDePacientes.CON_TURNOS)),
                contar(new CriterioDePacientes(null, null, profesionalId, 0, 1, FiltroDePacientes.CON_AUSENCIAS)));
    }

    @Override
    public boolean esVisible(long pacienteId, Long profesionalId) {
        String jpql = "select count(p) from Paciente p where p.id = :pacienteId and p.anonimizadoEn is null"
                + (profesionalId == null ? ""
                        : " and exists (select 1 from Turno t where t.pacienteId = p.id "
                                + "and t.profesionalId = :profesionalId)");
        TypedQuery<Long> consulta = em.createQuery(jpql, Long.class).setParameter("pacienteId", pacienteId);
        if (profesionalId != null) {
            consulta.setParameter("profesionalId", profesionalId);
        }
        return consulta.getSingleResult() > 0;
    }

    @Override
    public Map<EstadoTurno, Long> contarPorEstado(long pacienteId, Long profesionalId) {
        String jpql = "select t.estado, count(t) from Turno t where t.pacienteId = :pacienteId"
                + (profesionalId == null ? "" : " and t.profesionalId = :profesionalId") + " group by t.estado";
        TypedQuery<Object[]> consulta = em.createQuery(jpql, Object[].class).setParameter("pacienteId", pacienteId);
        if (profesionalId != null) {
            consulta.setParameter("profesionalId", profesionalId);
        }
        Map<EstadoTurno, Long> porEstado = new EnumMap<>(EstadoTurno.class);
        for (Object[] fila : consulta.getResultList()) {
            porEstado.put((EstadoTurno) fila[0], (Long) fila[1]);
        }
        return porEstado;
    }

    @Override
    public List<TurnoDelHistorial> historial(long pacienteId, Long profesionalId) {
        String jpql = "select new ar.dentaflow.aplicacion.pacientes.TurnoDelHistorial("
                + "t.id, t.inicio, t.fin, t.estado, t.esSobreturno, pe.id, pe.nombre, pr.id, pr.nombre, pr.apellido, "
                + "s.id, s.nombre) "
                + "from Turno t "
                + "join Profesional pr on pr.id = t.profesionalId "
                + "join Sillon s on s.id = t.sillonId "
                + "join Prestacion pe on pe.id = t.prestacionId "
                + "where t.pacienteId = :pacienteId"
                + (profesionalId == null ? "" : " and t.profesionalId = :profesionalId")
                + " order by t.inicio desc, t.id desc";
        TypedQuery<TurnoDelHistorial> consulta = em.createQuery(jpql, TurnoDelHistorial.class)
                .setParameter("pacienteId", pacienteId);
        if (profesionalId != null) {
            consulta.setParameter("profesionalId", profesionalId);
        }
        return consulta.getResultList();
    }

    private static String condiciones(CriterioDePacientes criterio) {
        StringBuilder where = new StringBuilder(" where p.anonimizadoEn is null");
        if (criterio.patron() != null) {
            where.append(" and (lower(p.nombre) like :patron escape '!'")
                    .append(" or lower(p.apellido) like :patron escape '!'")
                    .append(" or lower(concat(p.nombre, ' ', p.apellido)) like :patron escape '!'")
                    .append(" or lower(p.email) like :patron escape '!'");
            if (criterio.prefijoDni() != null) {
                where.append(" or p.dni like :prefijoDni");
            }
            where.append(')');
        }
        if (criterio.profesionalId() != null) {
            where.append(" and exists (select 1 from Turno tp where tp.pacienteId = p.id")
                    .append(" and tp.profesionalId = :profesionalId)");
        }
        // C-29 (design D7): con el rol profesional, el turno o la ausencia también tienen que ser suyos.
        String delProfesional = criterio.profesionalId() == null ? "" : " and tf.profesionalId = :profesionalId";
        if (criterio.filtro() == FiltroDePacientes.CON_TURNOS) {
            where.append(" and exists (select 1 from Turno tf where tf.pacienteId = p.id").append(delProfesional)
                    .append(')');
        } else if (criterio.filtro() == FiltroDePacientes.CON_AUSENCIAS) {
            where.append(" and exists (select 1 from Turno tf where tf.pacienteId = p.id")
                    .append(" and tf.estado in :ausencias").append(delProfesional).append(')');
        }
        return where.toString();
    }

    private static void parametros(Query consulta, CriterioDePacientes criterio) {
        if (criterio.patron() != null) {
            consulta.setParameter("patron", criterio.patron());
            if (criterio.prefijoDni() != null) {
                consulta.setParameter("prefijoDni", criterio.prefijoDni());
            }
        }
        if (criterio.profesionalId() != null) {
            consulta.setParameter("profesionalId", criterio.profesionalId());
        }
        if (criterio.filtro() == FiltroDePacientes.CON_AUSENCIAS) {
            consulta.setParameter("ausencias", AUSENCIAS);
        }
    }
}
