package ar.dentaflow.infraestructura.seed;

import ar.dentaflow.dominio.comun.ZonaHorariaConsultorio;
import ar.dentaflow.dominio.historiaclinica.ContenidoDeEvolucion;
import ar.dentaflow.dominio.historiaclinica.ContenidoDeFicha;
import ar.dentaflow.dominio.historiaclinica.EvolucionClinica;
import ar.dentaflow.dominio.historiaclinica.FichaClinica;
import ar.dentaflow.dominio.historiaclinica.HistoriaClinicaRepositorio;
import ar.dentaflow.dominio.turnos.EstadoTurno;
import jakarta.persistence.EntityManager;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Historia clínica de demostración (C-28, design D10; spec seed-demo). Corre después del escenario de turnos y, para
 * cada paciente de demostración con turnos {@code asistio} y sin antecedentes, carga antecedentes y una evolución por
 * atención, atribuida al profesional que lo atendió y vinculada a ese turno. Datos ficticios; idempotente; nunca
 * escribe contenido clínico en el log. Solo lee turnos (RN-GL-02).
 */
@Component
@Order(4)
@ConditionalOnProperty(name = "app.seed.demo", havingValue = "true")
public class SeedHistoriaClinicaDemo implements ApplicationRunner {

    private static final Logger LOG = LoggerFactory.getLogger(SeedHistoriaClinicaDemo.class);

    /** Antecedentes ficticios por DNI de demostración (SeedEscenarioDemo). */
    private static final Map<String, ContenidoDeFicha> ANTECEDENTES = Map.of(
            "30000101", new ContenidoDeFicha("Penicilina (urticaria)", null, "Asma leve controlada",
                    "Prefiere turnos por la mañana"),
            "30000102", new ContenidoDeFicha(null, "Enalapril 10 mg por día", "Hipertensión arterial controlada",
                    "Tomar la presión antes de procedimientos largos"),
            "30000103", new ContenidoDeFicha("Látex", "Ibuprofeno 400 mg a demanda", null,
                    "Ansiedad ante el torno: explicar cada paso"),
            "30000104", new ContenidoDeFicha(null, null, "Sin antecedentes de relevancia", null),
            "30000105", new ContenidoDeFicha("Amoxicilina", null, "Diabetes tipo 2 con dieta", null),
            "30000106", new ContenidoDeFicha(null, "Levotiroxina 50 mcg", "Hipotiroidismo", null),
            "30000107", new ContenidoDeFicha(null, null, null, "Bruxismo nocturno referido"),
            "30000108", new ContenidoDeFicha("Lidocaína con epinefrina (palpitaciones)", null, null,
                    "Usar anestésico sin vasoconstrictor"));

    /** Evolución ficticia según la prestación del turno atendido. */
    private record Plantilla(String pieza, String diagnostico, String tratamiento, String indicaciones) {
    }

    private static final Map<String, Plantilla> POR_PRESTACION = Map.of(
            SeedRecursosDemo.CONSULTA, new Plantilla("general", "Control de rutina: placa bacteriana leve",
                    "Examen clínico completo, índice de placa y enseñanza de técnica de cepillado",
                    "Cepillado tres veces por día e hilo dental por la noche"),
            SeedRecursosDemo.LIMPIEZA, new Plantilla("general", "Gingivitis marginal leve",
                    "Tartrectomía supragingival y profilaxis con pasta abrasiva",
                    "Evitar alimentos muy fríos o muy calientes durante 24 horas"),
            SeedRecursosDemo.ENDODONCIA, new Plantilla("46", "Pulpitis irreversible sintomática en 46",
                    "Apertura cameral, conductometría y medicación intraconducto con hidróxido de calcio",
                    "Analgésico si hay dolor; no masticar del lado tratado hasta la restauración definitiva"),
            SeedRecursosDemo.RESTAURACION, new Plantilla("36", "Caries oclusal en 36",
                    "Restauración con resina compuesta y ajuste oclusal",
                    "No comer durante 2 horas; consultar si hay sensibilidad persistente"),
            SeedRecursosDemo.ORTODONCIA, new Plantilla("general", "Apiñamiento anterior inferior leve",
                    "Control de aparatología y cambio de ligaduras",
                    "Dieta blanda por 48 horas y cepillado con cepillo interdental"),
            SeedRecursosDemo.BLANQUEAMIENTO, new Plantilla("general", "Discromía extrínseca generalizada",
                    "Blanqueamiento en consultorio con peróxido de hidrógeno",
                    "Evitar café, mate, té y vino tinto durante 48 horas"));

    private record Atencion(long turnoId, long pacienteId, long profesionalId, Instant inicio, String prestacion) {
    }

    private final HistoriaClinicaRepositorio historias;
    private final EntityManager em;
    private final PlatformTransactionManager transacciones;
    private final Clock reloj;

    public SeedHistoriaClinicaDemo(HistoriaClinicaRepositorio historias, EntityManager em,
            PlatformTransactionManager transacciones, Clock reloj) {
        this.historias = historias;
        this.em = em;
        this.transacciones = transacciones;
        this.reloj = reloj;
    }

    @Override
    public void run(ApplicationArguments args) {
        int pacientes = new TransactionTemplate(transacciones).execute(estado -> sembrar());
        if (pacientes > 0) {
            LOG.info("Historia clínica de demostración: {} pacientes", pacientes);
        }
    }

    private int sembrar() {
        int sembrados = 0;
        for (Map.Entry<String, ContenidoDeFicha> antecedentes : ANTECEDENTES.entrySet()) {
            List<Atencion> atenciones = atenciones(antecedentes.getKey());
            if (atenciones.isEmpty() || historias.fichaDe(atenciones.get(0).pacienteId()).isPresent()) {
                continue;
            }
            Instant ahora = reloj.instant();
            Atencion primera = atenciones.get(0);
            historias.guardar(FichaClinica.nueva(primera.pacienteId(), antecedentes.getValue(), primera.profesionalId(),
                    ahora));
            for (Atencion atencion : atenciones) {
                Plantilla plantilla = POR_PRESTACION.getOrDefault(atencion.prestacion(),
                        POR_PRESTACION.get(SeedRecursosDemo.CONSULTA));
                LocalDate fecha = LocalDate.ofInstant(atencion.inicio(), ZonaHorariaConsultorio.ZONA);
                historias.guardar(EvolucionClinica.nueva(atencion.pacienteId(), atencion.profesionalId(),
                        new ContenidoDeEvolucion(atencion.turnoId(), fecha, plantilla.pieza(), plantilla.diagnostico(),
                                plantilla.tratamiento(), plantilla.indicaciones(), null),
                        ahora));
            }
            sembrados++;
        }
        return sembrados;
    }

    /** Turnos {@code asistio} del paciente de demostración (no anonimizado), del más antiguo al más reciente. */
    private List<Atencion> atenciones(String dni) {
        return em.createQuery("select t.id, t.pacienteId, t.profesionalId, t.inicio, pr.nombre from Turno t "
                        + "join Paciente p on p.id = t.pacienteId join Prestacion pr on pr.id = t.prestacionId "
                        + "where p.dni = :dni and p.anonimizadoEn is null and t.estado = :asistio "
                        + "order by t.inicio, t.id", Object[].class)
                .setParameter("dni", dni)
                .setParameter("asistio", EstadoTurno.ASISTIO)
                .getResultStream()
                .map(fila -> new Atencion((Long) fila[0], (Long) fila[1], (Long) fila[2], (Instant) fila[3],
                        (String) fila[4]))
                .toList();
    }
}
