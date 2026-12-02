package ar.dentaflow.infraestructura.seed;

import ar.dentaflow.aplicacion.auditoria.ServicioDeAuditoria;
import ar.dentaflow.aplicacion.listaespera.ServicioDeListaDeEspera;
import ar.dentaflow.aplicacion.listaespera.SolicitudListaEspera;
import ar.dentaflow.aplicacion.pacientes.DatosPaciente;
import ar.dentaflow.aplicacion.pacientes.ServicioDePacientes;
import ar.dentaflow.aplicacion.turnos.ServicioDeTurnos;
import ar.dentaflow.aplicacion.turnos.SolicitudDeTurno;
import ar.dentaflow.dominio.auditoria.Actor;
import ar.dentaflow.dominio.comun.ZonaHorariaConsultorio;
import ar.dentaflow.dominio.listaespera.ListaEsperaRepositorio;
import ar.dentaflow.dominio.pacientes.Paciente;
import ar.dentaflow.dominio.pacientes.PacienteRepositorio;
import ar.dentaflow.dominio.recursos.Prestacion;
import ar.dentaflow.dominio.recursos.PrestacionRepositorio;
import ar.dentaflow.dominio.recursos.Profesional;
import ar.dentaflow.dominio.recursos.ProfesionalRepositorio;
import ar.dentaflow.dominio.recursos.Sillon;
import ar.dentaflow.dominio.recursos.SillonRepositorio;
import ar.dentaflow.dominio.turnos.CerrojoDeRecursos;
import ar.dentaflow.dominio.turnos.EstadoTurno;
import ar.dentaflow.dominio.turnos.GeneradorDeTokens;
import ar.dentaflow.dominio.turnos.OrigenTurno;
import ar.dentaflow.dominio.turnos.RestriccionDeAgenda;
import ar.dentaflow.dominio.turnos.Turno;
import ar.dentaflow.dominio.turnos.TurnoRepositorio;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Escenario de demostración (C-26, design D7): 8 pacientes ficticios, turnos entre el día hábil anterior y los dos
 * siguientes en estados {@code asistio}, {@code confirmado} y {@code pendiente}, y 2 entradas activas en la lista de
 * espera. Solo existe con {@code app.seed.demo=true} y corre después de los recursos.
 *
 * <p>Los turnos se crean con {@link ServicioDeTurnos}, la única vía de escritura (bloqueo pesimista de profesional y
 * sillón, verificación de horario y bloqueos, y auditoría), en una transacción {@code READ COMMITTED} por turno. Esa
 * instancia usa un reloj fijado a las 00:00 del primer día del escenario para poder sembrar turnos que ya pasaron; el
 * reloj de la aplicación no cambia. Es idempotente: los turnos solo se crean si el primer paciente de demostración no
 * existía, y la lista de espera solo si esos pacientes no tienen entradas. Nunca escribe datos personales en el log.
 */
@Component
@Order(2)
@ConditionalOnProperty(name = "app.seed.demo", havingValue = "true")
public class SeedEscenarioDemo implements ApplicationRunner {

    private static final Logger LOG = LoggerFactory.getLogger(SeedEscenarioDemo.class);

    /** Pacientes ficticios: DNI 30.000.1xx, emails de example.com y teléfonos 5555 (Ley 25.326). */
    private static final List<DatosPaciente> PACIENTES = List.of(
            paciente("30000101", "Lucía", "Fernández"),
            paciente("30000102", "Tomás", "Gutiérrez"),
            paciente("30000103", "Valentina", "Romero"),
            paciente("30000104", "Joaquín", "Herrera"),
            paciente("30000105", "Camila", "Acosta"),
            paciente("30000106", "Mateo", "Sosa"),
            paciente("30000107", "Martina", "Ríos"),
            paciente("30000108", "Benjamín", "Molina"));

    /** Día del escenario: -1 es el día hábil anterior, 0 es hoy y n &gt; 0 el n-ésimo hábil siguiente. */
    private record TurnoDemo(int paciente, int dia, String hora, String profesional, String sillon,
            String prestacion, EstadoTurno estado) {
    }

    private static final List<TurnoDemo> TURNOS = List.of(
            new TurnoDemo(0, -1, "09:00", SeedRecursosDemo.EMAIL_LAURA, SeedRecursosDemo.SILLON_1,
                    SeedRecursosDemo.CONSULTA, EstadoTurno.ASISTIO),
            new TurnoDemo(1, -1, "09:00", SeedRecursosDemo.EMAIL_MARTIN, SeedRecursosDemo.SILLON_2,
                    SeedRecursosDemo.LIMPIEZA, EstadoTurno.ASISTIO),
            new TurnoDemo(2, -1, "10:00", SeedRecursosDemo.EMAIL_SOFIA, SeedRecursosDemo.SILLON_1,
                    SeedRecursosDemo.ENDODONCIA, EstadoTurno.ASISTIO),
            // C-28 (design D10): Valentina también se atendió con Laura, para que la profesional de demostración vea
            // una historia clínica con evoluciones de dos profesionales.
            new TurnoDemo(2, -1, "12:00", SeedRecursosDemo.EMAIL_LAURA, SeedRecursosDemo.SILLON_2,
                    SeedRecursosDemo.CONSULTA, EstadoTurno.ASISTIO),
            new TurnoDemo(3, 0, "09:00", SeedRecursosDemo.EMAIL_LAURA, SeedRecursosDemo.SILLON_1,
                    SeedRecursosDemo.LIMPIEZA, EstadoTurno.CONFIRMADO),
            new TurnoDemo(4, 0, "09:30", SeedRecursosDemo.EMAIL_MARTIN, SeedRecursosDemo.SILLON_2,
                    SeedRecursosDemo.RESTAURACION, EstadoTurno.CONFIRMADO),
            new TurnoDemo(5, 0, "11:00", SeedRecursosDemo.EMAIL_SOFIA, SeedRecursosDemo.SILLON_1,
                    SeedRecursosDemo.BLANQUEAMIENTO, EstadoTurno.CONFIRMADO),
            new TurnoDemo(6, 0, "14:00", SeedRecursosDemo.EMAIL_LAURA, SeedRecursosDemo.SILLON_2,
                    SeedRecursosDemo.ORTODONCIA, EstadoTurno.PENDIENTE),
            new TurnoDemo(7, 0, "16:00", SeedRecursosDemo.EMAIL_MARTIN, SeedRecursosDemo.SILLON_1,
                    SeedRecursosDemo.CONSULTA, EstadoTurno.PENDIENTE),
            new TurnoDemo(0, 1, "09:00", SeedRecursosDemo.EMAIL_SOFIA, SeedRecursosDemo.SILLON_1,
                    SeedRecursosDemo.CONSULTA, EstadoTurno.CONFIRMADO),
            new TurnoDemo(1, 1, "10:00", SeedRecursosDemo.EMAIL_LAURA, SeedRecursosDemo.SILLON_2,
                    SeedRecursosDemo.ENDODONCIA, EstadoTurno.PENDIENTE),
            new TurnoDemo(2, 1, "15:00", SeedRecursosDemo.EMAIL_MARTIN, SeedRecursosDemo.SILLON_1,
                    SeedRecursosDemo.LIMPIEZA, EstadoTurno.CONFIRMADO),
            new TurnoDemo(4, 2, "09:30", SeedRecursosDemo.EMAIL_LAURA, SeedRecursosDemo.SILLON_1,
                    SeedRecursosDemo.RESTAURACION, EstadoTurno.PENDIENTE),
            new TurnoDemo(5, 2, "11:00", SeedRecursosDemo.EMAIL_MARTIN, SeedRecursosDemo.SILLON_2,
                    SeedRecursosDemo.ORTODONCIA, EstadoTurno.CONFIRMADO),
            new TurnoDemo(7, 2, "14:30", SeedRecursosDemo.EMAIL_SOFIA, SeedRecursosDemo.SILLON_2,
                    SeedRecursosDemo.BLANQUEAMIENTO, EstadoTurno.PENDIENTE));

    private final ServicioDePacientes servicioDePacientes;
    private final ServicioDeListaDeEspera servicioDeListaDeEspera;
    private final PacienteRepositorio pacientes;
    private final PrestacionRepositorio prestaciones;
    private final ProfesionalRepositorio profesionales;
    private final SillonRepositorio sillones;
    private final ListaEsperaRepositorio listaEspera;
    private final TurnoRepositorio turnos;
    private final CerrojoDeRecursos cerrojo;
    private final GeneradorDeTokens generadorDeTokens;
    private final ObjectProvider<RestriccionDeAgenda> restricciones;
    private final ServicioDeAuditoria auditoria;
    private final ApplicationEventPublisher eventos;
    private final PlatformTransactionManager transacciones;
    private final JdbcTemplate jdbc;
    private final Clock reloj;

    public SeedEscenarioDemo(ServicioDePacientes servicioDePacientes, ServicioDeListaDeEspera servicioDeListaDeEspera,
            PacienteRepositorio pacientes, PrestacionRepositorio prestaciones, ProfesionalRepositorio profesionales,
            SillonRepositorio sillones, ListaEsperaRepositorio listaEspera, TurnoRepositorio turnos,
            CerrojoDeRecursos cerrojo, GeneradorDeTokens generadorDeTokens,
            ObjectProvider<RestriccionDeAgenda> restricciones, ServicioDeAuditoria auditoria,
            ApplicationEventPublisher eventos, PlatformTransactionManager transacciones, JdbcTemplate jdbc,
            Clock reloj) {
        this.servicioDePacientes = servicioDePacientes;
        this.servicioDeListaDeEspera = servicioDeListaDeEspera;
        this.pacientes = pacientes;
        this.prestaciones = prestaciones;
        this.profesionales = profesionales;
        this.sillones = sillones;
        this.listaEspera = listaEspera;
        this.turnos = turnos;
        this.cerrojo = cerrojo;
        this.generadorDeTokens = generadorDeTokens;
        this.restricciones = restricciones;
        this.auditoria = auditoria;
        this.eventos = eventos;
        this.transacciones = transacciones;
        this.jdbc = jdbc;
        this.reloj = reloj;
    }

    private static DatosPaciente paciente(String dni, String nombre, String apellido) {
        String email = sinTildes(nombre + "." + apellido).toLowerCase(Locale.ROOT) + "@example.com";
        return new DatosPaciente(dni, nombre, apellido, "11 5555-0" + dni.substring(5), email, null);
    }

    private static String sinTildes(String texto) {
        return Normalizer.normalize(texto, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
    }

    @Override
    public void run(ApplicationArguments args) {
        Optional<Recursos> recursos = Recursos.cargar(prestaciones, profesionales, sillones);
        if (recursos.isEmpty()) {
            LOG.info("Escenario de demostración omitido: faltan los recursos de demostración");
            return;
        }
        Optional<Long> personal = personalDelConsultorio();
        CalendarioDelEscenario calendario = CalendarioDelEscenario.desde(LocalDate.now(reloj.withZone(
                ZonaHorariaConsultorio.ZONA)));
        boolean conTurnos = pacientes.buscarPorDni(PACIENTES.get(0).dni()).isEmpty();
        List<Paciente> registrados = PACIENTES.stream().map(servicioDePacientes::registrarDesdeRecepcion).toList();
        if (conTurnos) {
            int creados = sembrarTurnos(recursos.get(), registrados, calendario, personal);
            LOG.info("Escenario de demostración: {} pacientes y {} turnos", registrados.size(), creados);
        }
        personal.ifPresentOrElse(usuario -> sembrarListaDeEspera(recursos.get(), registrados, calendario, usuario),
                () -> LOG.info("Lista de espera de demostración omitida: no hay administrador ni recepción activos"));
    }

    private int sembrarTurnos(Recursos recursos, List<Paciente> registrados, CalendarioDelEscenario calendario,
            Optional<Long> personal) {
        Instant inicioDelEscenario = calendario.anterior().atStartOfDay(ZonaHorariaConsultorio.ZONA).toInstant();
        ServicioDeTurnos servicio = new ServicioDeTurnos(turnos, pacientes, prestaciones, profesionales, sillones,
                cerrojo, generadorDeTokens, restricciones, auditoria, eventos,
                Clock.fixed(inicioDelEscenario, ZonaHorariaConsultorio.ZONA));
        TransactionTemplate transaccion = new TransactionTemplate(transacciones);
        transaccion.setIsolationLevel(TransactionDefinition.ISOLATION_READ_COMMITTED);
        Actor actor = personal.map(Actor::usuario).orElse(Actor.paciente());
        OrigenTurno origen = personal.isPresent() ? OrigenTurno.RECEPCION : OrigenTurno.ONLINE;
        Instant ahora = reloj.instant();

        int creados = 0;
        for (TurnoDemo demo : TURNOS) {
            Instant inicio = inicio(calendario, demo);
            SolicitudDeTurno solicitud = new SolicitudDeTurno(registrados.get(demo.paciente()).getId(),
                    recursos.profesional(demo.profesional()), recursos.sillon(demo.sillon()),
                    recursos.prestacion(demo.prestacion()), inicio, origen, false, actor);
            EstadoTurno estado = inicio.isBefore(ahora) ? EstadoTurno.ASISTIO : demo.estado();
            try {
                transaccion.executeWithoutResult(t -> {
                    Turno turno = servicio.crear(solicitud).turno();
                    if (estado == EstadoTurno.CONFIRMADO) {
                        servicio.confirmar(turno.getId(), Actor.paciente());
                    } else if (estado == EstadoTurno.ASISTIO) {
                        servicio.cambiarEstado(turno.getId(), EstadoTurno.ASISTIO,
                                personal.map(Actor::usuario).orElse(Actor.sistema()));
                    }
                });
                creados++;
            } catch (RuntimeException e) {
                LOG.warn("Turno de demostración omitido: {}", e.getMessage());
            }
        }
        return creados;
    }

    private void sembrarListaDeEspera(Recursos recursos, List<Paciente> registrados,
            CalendarioDelEscenario calendario, long usuario) {
        Set<Long> ids = registrados.stream().map(Paciente::getId).collect(Collectors.toSet());
        boolean yaSembrada = listaEspera.listarPorEstadoOpcional(null).stream()
                .anyMatch(entrada -> ids.contains(entrada.getPacienteId()));
        if (yaSembrada) {
            return;
        }
        servicioDeListaDeEspera.registrar(new SolicitudListaEspera(registrados.get(6).getId(),
                recursos.prestacion(SeedRecursosDemo.ENDODONCIA), recursos.profesional(SeedRecursosDemo.EMAIL_SOFIA),
                calendario.hoy(), calendario.siguiente(5), null, null), usuario);
        servicioDeListaDeEspera.registrar(new SolicitudListaEspera(registrados.get(3).getId(),
                recursos.prestacion(SeedRecursosDemo.BLANQUEAMIENTO), null, calendario.siguiente(1),
                calendario.siguiente(8), LocalTime.of(14, 0), LocalTime.of(18, 0)), usuario);
        LOG.info("Lista de espera de demostración: 2 entradas activas");
    }

    private static Instant inicio(CalendarioDelEscenario calendario, TurnoDemo demo) {
        LocalDate fecha = demo.dia() < 0 ? calendario.anterior()
                : demo.dia() == 0 ? calendario.hoy() : calendario.siguiente(demo.dia());
        return fecha.atTime(LocalTime.parse(demo.hora())).atZone(ZonaHorariaConsultorio.ZONA).toInstant();
    }

    /** Usuario activo de recepción (o, si no hay, administrador) a cuyo nombre se cargan los datos. */
    private Optional<Long> personalDelConsultorio() {
        List<Long> ids = jdbc.queryForList("SELECT id FROM usuario WHERE activo = TRUE "
                + "AND rol IN ('recepcion', 'administrador') "
                + "AND email NOT LIKE 'mysql-le-%' AND email NOT LIKE 'agenda-%' "
                + "ORDER BY CASE rol WHEN 'recepcion' THEN 0 ELSE 1 END, id", Long.class);
        return ids.stream().findFirst();
    }

    /** Ids de los recursos de demostración por nombre o email; vacío si falta alguno. */
    private record Recursos(Map<String, Long> prestaciones, Map<String, Long> profesionales,
            Map<String, Long> sillones) {

        static Optional<Recursos> cargar(PrestacionRepositorio prestaciones, ProfesionalRepositorio profesionales,
                SillonRepositorio sillones) {
            Map<String, Long> porPrestacion = prestaciones.listarActivas().stream()
                    .collect(Collectors.toMap(Prestacion::getNombre, Prestacion::getId, (a, b) -> a));
            Map<String, Long> porProfesional = profesionales.listarActivos().stream()
                    .collect(Collectors.toMap(p -> p.getEmail().toLowerCase(Locale.ROOT), Profesional::getId, (a, b) -> a));
            Map<String, Long> porSillon = sillones.listarActivos().stream()
                    .collect(Collectors.toMap(Sillon::getNombre, Sillon::getId, (a, b) -> a));
            List<String> faltan = new ArrayList<>();
            TURNOS.forEach(turno -> {
                faltaSi(!porPrestacion.containsKey(turno.prestacion()), faltan, turno.prestacion());
                faltaSi(!porProfesional.containsKey(turno.profesional()), faltan, turno.profesional());
                faltaSi(!porSillon.containsKey(turno.sillon()), faltan, turno.sillon());
            });
            return faltan.isEmpty() ? Optional.of(new Recursos(porPrestacion, porProfesional, porSillon))
                    : Optional.empty();
        }

        private static void faltaSi(boolean falta, List<String> faltan, String recurso) {
            if (falta) {
                faltan.add(recurso);
            }
        }

        long prestacion(String nombre) {
            return prestaciones.get(nombre);
        }

        long profesional(String email) {
            return profesionales.get(email);
        }

        long sillon(String nombre) {
            return sillones.get(nombre);
        }
    }
}
