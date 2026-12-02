package ar.dentaflow.infraestructura.seed;

import ar.dentaflow.dominio.disponibilidad.HorarioAtencion;
import ar.dentaflow.dominio.disponibilidad.HorarioAtencionRepositorio;
import ar.dentaflow.dominio.recursos.Prestacion;
import ar.dentaflow.dominio.recursos.PrestacionRepositorio;
import ar.dentaflow.dominio.recursos.Profesional;
import ar.dentaflow.dominio.recursos.ProfesionalRepositorio;
import ar.dentaflow.dominio.recursos.Sillon;
import ar.dentaflow.dominio.recursos.SillonRepositorio;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Recursos de demostración del consultorio (C-03, C-06 y C-26 design D7). Solo existe cuando
 * {@code app.seed.demo=true} (perfil {@code dev}, o {@code APP_SEED_DEMO=true} en una demo): nunca corre en
 * {@code test} ni en {@code it-mysql}. Actúa solo sobre una base vacía o que ya tiene los profesionales de
 * demostración (por su email {@code example.com}); una base con recursos propios no se toca. Es idempotente: busca
 * cada recurso por nombre o email, completa lo que falta, renombra lo de versiones anteriores del seed y desactiva
 * (sin borrar) las prestaciones de demostración viejas. Al terminar, en una base de demostración solo queda activo el
 * catálogo de demostración: cualquier otro profesional, sillón o prestación se desactiva (es reversible desde
 * Recursos). Todos los datos son ficticios.
 */
@Component
@Order(1)
@ConditionalOnProperty(name = "app.seed.demo", havingValue = "true")
public class SeedRecursosDemo implements ApplicationRunner {

    private static final Logger LOG = LoggerFactory.getLogger(SeedRecursosDemo.class);

    static final String CONSULTA = "Consulta y Diagnóstico";
    static final String LIMPIEZA = "Limpieza Dental y Profilaxis";
    static final String RESTAURACION = "Restauración con Resina";
    static final String ENDODONCIA = "Endodoncia / Conducto";
    static final String BLANQUEAMIENTO = "Blanqueamiento Dental";
    static final String ORTODONCIA = "Control de Ortodoncia";

    private static final Map<String, Integer> PRESTACIONES = new LinkedHashMap<>();

    static {
        PRESTACIONES.put(CONSULTA, 30);
        PRESTACIONES.put(LIMPIEZA, 30);
        PRESTACIONES.put(RESTAURACION, 45);
        PRESTACIONES.put(ENDODONCIA, 60);
        PRESTACIONES.put(BLANQUEAMIENTO, 60);
        PRESTACIONES.put(ORTODONCIA, 30);
    }

    /** Prestaciones de versiones anteriores del seed: se desactivan, porque pueden tener turnos. */
    private static final Set<String> PRESTACIONES_VIEJAS = Set.of("limpieza (profilaxis)", "obturación (arreglo)",
            "extracción simple", "blanqueamiento");

    static final String EMAIL_LAURA = "laura.mendez@example.com";
    static final String EMAIL_MARTIN = "martin.pereyra@example.com";
    static final String EMAIL_SOFIA = "sofia.quiroga@example.com";
    /** Emails de los mismos profesionales en las versiones anteriores del seed (C-03). */
    private static final String EMAIL_LAURA_ANTERIOR = "laura.ejemplo@example.com";
    private static final String EMAIL_MARTIN_ANTERIOR = "martin.prueba@example.com";
    private static final String EMAIL_SOFIA_ANTERIOR = "sofia.demo@example.com";
    private static final Set<String> EMAILS_DEMO = Set.of(EMAIL_LAURA, EMAIL_MARTIN, EMAIL_SOFIA,
            EMAIL_LAURA_ANTERIOR, EMAIL_MARTIN_ANTERIOR, EMAIL_SOFIA_ANTERIOR);

    static final String SILLON_1 = "Sillón 1";
    static final String SILLON_2 = "Sillón 2";

    private static final List<DayOfWeek> DIAS_HABILES = List.of(DayOfWeek.MONDAY, DayOfWeek.TUESDAY,
            DayOfWeek.WEDNESDAY, DayOfWeek.THURSDAY, DayOfWeek.FRIDAY);
    private static final List<LocalTime[]> RANGOS_DEL_DIA = List.of(
            new LocalTime[] {LocalTime.of(9, 0), LocalTime.of(13, 0)},
            new LocalTime[] {LocalTime.of(14, 0), LocalTime.of(18, 0)});

    private final ProfesionalRepositorio profesionales;
    private final SillonRepositorio sillones;
    private final PrestacionRepositorio prestaciones;
    private final HorarioAtencionRepositorio horarios;

    public SeedRecursosDemo(ProfesionalRepositorio profesionales, SillonRepositorio sillones,
            PrestacionRepositorio prestaciones, HorarioAtencionRepositorio horarios) {
        this.profesionales = profesionales;
        this.sillones = sillones;
        this.prestaciones = prestaciones;
        this.horarios = horarios;
    }

    /** {@code true} si el email es de un profesional de demostración. */
    static boolean esProfesionalDemo(String email) {
        return email != null && EMAILS_DEMO.contains(email.toLowerCase(Locale.ROOT));
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!esBaseDeDemostracion()) {
            LOG.info("Seed de recursos omitido: la base tiene recursos propios, no de demostración");
            return;
        }
        Map<String, Prestacion> porNombre = asegurarPrestaciones();
        asegurarSillon(SILLON_1);
        asegurarSillon(SILLON_2);
        asegurarProfesional("Laura", "Méndez", "MP-0001", EMAIL_LAURA, EMAIL_LAURA_ANTERIOR, porNombre,
                CONSULTA, LIMPIEZA, RESTAURACION, ENDODONCIA, BLANQUEAMIENTO, ORTODONCIA);
        asegurarProfesional("Martín", "Pereyra", "MP-0002", EMAIL_MARTIN, EMAIL_MARTIN_ANTERIOR, porNombre,
                CONSULTA, LIMPIEZA, RESTAURACION, ORTODONCIA);
        asegurarProfesional("Sofía", "Quiroga", "MP-0003", EMAIL_SOFIA, EMAIL_SOFIA_ANTERIOR, porNombre,
                CONSULTA, LIMPIEZA, ENDODONCIA, BLANQUEAMIENTO);
        sembrarHorarios();
        int desactivados = dejarActivoSoloElCatalogo();
        LOG.info("Seed de recursos listo: 3 profesionales, 2 sillones y 6 prestaciones de demostración activos{}",
                desactivados == 0 ? "" : "; " + desactivados + " recursos ajenos al catálogo desactivados");
    }

    /** Desactiva lo que no es del catálogo de demostración (por ejemplo, residuos de pruebas que no se pudieron borrar). */
    private int dejarActivoSoloElCatalogo() {
        Set<String> emails = Set.of(EMAIL_LAURA, EMAIL_MARTIN, EMAIL_SOFIA);
        int total = 0;
        for (Profesional profesional : profesionales.listarTodos()) {
            if (profesional.isActivo() && !emails.contains(profesional.getEmail().toLowerCase(Locale.ROOT))) {
                profesional.desactivar();
                profesionales.guardar(profesional);
                total++;
            }
        }
        for (Sillon sillon : sillones.listarTodos()) {
            if (sillon.isActivo() && !sillon.getNombre().equals(SILLON_1) && !sillon.getNombre().equals(SILLON_2)) {
                sillon.desactivar();
                sillones.guardar(sillon);
                total++;
            }
        }
        for (Prestacion prestacion : prestaciones.listarTodas()) {
            if (prestacion.isActiva() && !PRESTACIONES.containsKey(prestacion.getNombre())) {
                prestacion.desactivar();
                prestaciones.guardar(prestacion);
                total++;
            }
        }
        return total;
    }

    private boolean esBaseDeDemostracion() {
        List<Profesional> todos = profesionales.listarTodos();
        boolean vacia = todos.isEmpty() && sillones.listarTodos().isEmpty() && prestaciones.listarTodas().isEmpty();
        return vacia || todos.stream().anyMatch(profesional -> esProfesionalDemo(profesional.getEmail()));
    }

    private Map<String, Prestacion> asegurarPrestaciones() {
        List<Prestacion> existentes = prestaciones.listarTodas();
        for (Prestacion vieja : existentes) {
            if (PRESTACIONES_VIEJAS.contains(vieja.getNombre().toLowerCase(Locale.ROOT)) && vieja.isActiva()) {
                vieja.desactivar();
                prestaciones.guardar(vieja);
            }
        }
        Map<String, Prestacion> porNombre = new LinkedHashMap<>();
        PRESTACIONES.forEach((nombre, duracion) -> {
            Prestacion prestacion = existentes.stream()
                    .filter(existente -> existente.getNombre().equalsIgnoreCase(nombre))
                    .findFirst()
                    .orElseGet(() -> Prestacion.nueva(nombre, duracion));
            prestacion.actualizar(nombre, duracion);
            prestacion.activar();
            porNombre.put(nombre, prestaciones.guardar(prestacion));
        });
        return porNombre;
    }

    private void asegurarSillon(String nombre) {
        Sillon sillon = sillones.listarTodos().stream()
                .filter(existente -> existente.getNombre().equalsIgnoreCase(nombre))
                .findFirst()
                .orElseGet(() -> Sillon.nuevo(nombre));
        sillon.activar();
        sillones.guardar(sillon);
    }

    private void asegurarProfesional(String nombre, String apellido, String matricula, String email,
            String emailAnterior, Map<String, Prestacion> porNombre, String... habilitadas) {
        Optional<Profesional> existente = profesionales.listarTodos().stream()
                .filter(profesional -> profesional.getEmail().equalsIgnoreCase(email)
                        || profesional.getEmail().equalsIgnoreCase(emailAnterior))
                .findFirst();
        Profesional profesional = existente.orElseGet(() -> Profesional.nuevo(nombre, apellido, matricula, email));
        profesional.actualizarDatos(nombre, apellido, matricula, email);
        profesional.activar();
        for (String prestacion : habilitadas) {
            profesional.habilitarPrestacion(porNombre.get(prestacion));
        }
        profesionales.guardar(profesional);
    }

    /** Lunes a viernes 09:00–13:00 y 14:00–18:00 para cada profesional demo sin horario cargado. */
    private void sembrarHorarios() {
        for (Profesional profesional : profesionales.listarTodos()) {
            if (!esProfesionalDemo(profesional.getEmail())
                    || !horarios.listarDelProfesional(profesional.getId()).isEmpty()) {
                continue;
            }
            for (DayOfWeek dia : DIAS_HABILES) {
                for (LocalTime[] rango : RANGOS_DEL_DIA) {
                    horarios.guardar(HorarioAtencion.nuevo(profesional.getId(), dia, rango[0], rango[1]));
                }
            }
        }
    }
}
