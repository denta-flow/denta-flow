package ar.dentaflow.infraestructura.persistencia.historiaclinica;

import ar.dentaflow.dominio.historiaclinica.EvolucionClinica;
import ar.dentaflow.dominio.historiaclinica.FichaClinica;
import ar.dentaflow.dominio.historiaclinica.HistoriaClinicaRepositorio;
import ar.dentaflow.dominio.historiaclinica.VersionDeEvolucion;
import ar.dentaflow.dominio.historiaclinica.VersionDeFichaClinica;
import jakarta.persistence.EntityManager;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Repository;

/**
 * Persistencia de la historia clínica (C-28) con el mapeo de {@code META-INF/orm/historiaclinica.xml}. Inserta y
 * actualiza; nunca borra (Ley 26.529, design D2).
 */
@Repository
public class HistoriaClinicaRepositorioJpa implements HistoriaClinicaRepositorio {

    private final EntityManager em;

    public HistoriaClinicaRepositorioJpa(EntityManager em) {
        this.em = em;
    }

    @Override
    public Optional<FichaClinica> fichaDe(long pacienteId) {
        return Optional.ofNullable(em.find(FichaClinica.class, pacienteId));
    }

    @Override
    public FichaClinica guardar(FichaClinica ficha) {
        if (!em.contains(ficha)) {
            em.persist(ficha);
        }
        return ficha;
    }

    @Override
    public void guardarVersion(VersionDeFichaClinica version) {
        em.persist(version);
    }

    @Override
    public List<EvolucionClinica> evolucionesDe(long pacienteId) {
        return em.createQuery("select e from EvolucionClinica e where e.pacienteId = :pacienteId "
                        + "order by e.fechaAtencion desc, e.id desc", EvolucionClinica.class)
                .setParameter("pacienteId", pacienteId)
                .getResultList();
    }

    @Override
    public Optional<EvolucionClinica> evolucion(long evolucionId) {
        return Optional.ofNullable(em.find(EvolucionClinica.class, evolucionId));
    }

    @Override
    public EvolucionClinica guardar(EvolucionClinica evolucion) {
        if (evolucion.getId() == null) {
            em.persist(evolucion);
            return evolucion;
        }
        return em.merge(evolucion);
    }

    @Override
    public void guardarVersion(VersionDeEvolucion version) {
        em.persist(version);
    }

    @Override
    public List<VersionDeEvolucion> versionesDe(long evolucionId) {
        return em.createQuery("select v from VersionDeEvolucion v where v.evolucionId = :evolucionId "
                        + "order by v.reemplazadoEn desc, v.id desc", VersionDeEvolucion.class)
                .setParameter("evolucionId", evolucionId)
                .getResultList();
    }

    @Override
    public Map<Long, Long> cantidadDeVersiones(long pacienteId) {
        List<Object[]> filas = em.createQuery("select v.evolucionId, count(v) from VersionDeEvolucion v "
                        + "where v.evolucionId in (select e.id from EvolucionClinica e where e.pacienteId = :pacienteId) "
                        + "group by v.evolucionId", Object[].class)
                .setParameter("pacienteId", pacienteId)
                .getResultList();
        Map<Long, Long> cantidades = new HashMap<>();
        filas.forEach(fila -> cantidades.put((Long) fila[0], (Long) fila[1]));
        return cantidades;
    }
}
