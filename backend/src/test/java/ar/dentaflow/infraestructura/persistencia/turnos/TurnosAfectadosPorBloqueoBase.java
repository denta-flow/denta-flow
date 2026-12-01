package ar.dentaflow.infraestructura.persistencia.turnos;

import static org.assertj.core.api.Assertions.assertThat;

import ar.dentaflow.aplicacion.disponibilidad.TurnoAfectado;
import ar.dentaflow.aplicacion.disponibilidad.TurnosAfectadosPorBloqueo;
import ar.dentaflow.dominio.disponibilidad.Bloqueo;
import ar.dentaflow.dominio.disponibilidad.MotivoBloqueo;
import ar.dentaflow.dominio.turnos.EstadoTurno;
import ar.dentaflow.dominio.turnos.OrigenTurno;
import ar.dentaflow.dominio.turnos.Turno;
import ar.dentaflow.dominio.turnos.TurnoRepositorio;
import ar.dentaflow.escenarios.EscenarioDeAgendaJdbc;
import jakarta.persistence.EntityManager;
import java.time.Duration;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

/**
 * Spec bloqueos-agenda — "Aviso de turnos afectados" (DD-12, PA-11) sobre la tabla {@code turno} real: solo
 * informa turnos {@code pendiente} o {@code confirmado} que se superponen con la franja y el ámbito del
 * bloqueo, ordenados por inicio, con ids e instantes (sin datos personales del paciente, Ley 25.326). Usa
 * fechas de 2032 y filtra por los turnos propios para no cruzarse con otros datos de la base compartida. Los
 * turnos se guardan por JPA (no por JDBC) para que los instantes pasen por el mismo mapeo UTC que la consulta.
 */
@Transactional
abstract class TurnosAfectadosPorBloqueoBase {

    private static final Instant NUEVE = Instant.parse("2032-04-05T12:00:00Z");
    private static final Instant DIEZ = Instant.parse("2032-04-05T13:00:00Z");
    private static final Instant ONCE = Instant.parse("2032-04-05T14:00:00Z");
    private static final Instant DOCE = Instant.parse("2032-04-05T15:00:00Z");
    private static final Instant AHORA = Instant.parse("2032-04-01T12:00:00Z");
    private static final long ADMIN = 1L;

    @Autowired
    private TurnosAfectadosPorBloqueo turnosAfectados;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private TurnoRepositorio turnos;

    @Autowired
    private EntityManager em;

    private EscenarioDeAgendaJdbc escenario;
    private final Set<Long> propios = new HashSet<>();
    private long paciente;
    private long profesionalA;
    private long profesionalB;
    private long sillonA;
    private long sillonB;
    private long prestacion;
    private long usuario;

    @BeforeEach
    void crearRecursos() {
        escenario = new EscenarioDeAgendaJdbc(jdbc);
        paciente = escenario.paciente();
        profesionalA = escenario.profesional();
        profesionalB = escenario.profesional();
        sillonA = escenario.sillon();
        sillonB = escenario.sillon();
        prestacion = escenario.prestacion(30);
        usuario = escenario.usuario();
    }

    private long turno(long profesional, long sillon, Instant inicio, Instant fin, String estado, boolean sobreturno) {
        Turno turno = Turno.nuevo(paciente, profesional, sillon, prestacion, inicio,
                (int) Duration.between(inicio, fin).toMinutes(), OrigenTurno.RECEPCION, sobreturno, usuario, AHORA,
                escenario.tokenNuevo());
        EstadoTurno destino = EstadoTurno.desdeCodigo(estado);
        if (destino != EstadoTurno.PENDIENTE) {
            turno.cambiarEstado(destino);
        }
        long id = turnos.guardar(turno).getId();
        em.flush();
        propios.add(id);
        return id;
    }

    private List<TurnoAfectado> afectadosPropios(Bloqueo bloqueo) {
        return turnosAfectados.listar(bloqueo).stream().filter(t -> propios.contains(t.turnoId())).toList();
    }

    @Test
    void bloqueoDeProfesionalInformaSoloSusTurnosActivosQueSeSuperponen() {
        long pendiente = turno(profesionalA, sillonA, NUEVE, DIEZ, "pendiente", false);
        long confirmado = turno(profesionalA, sillonB, DIEZ, ONCE, "confirmado", false);
        long sobreturno = turno(profesionalA, sillonA, NUEVE, DIEZ, "pendiente", true);
        turno(profesionalA, sillonA, NUEVE, DIEZ, "cancelado", false);
        turno(profesionalA, sillonA, NUEVE, DIEZ, "asistio", false);
        turno(profesionalA, sillonA, NUEVE, DIEZ, "ausente", false);
        turno(profesionalA, sillonA, NUEVE, DIEZ, "ausente_con_aviso", false);
        turno(profesionalB, sillonA, NUEVE, DIEZ, "pendiente", false);
        turno(profesionalA, sillonA, ONCE, DOCE, "pendiente", false);

        Bloqueo bloqueo = Bloqueo.deProfesional(profesionalA, NUEVE, ONCE, MotivoBloqueo.AUSENCIA, null, ADMIN, AHORA);

        assertThat(afectadosPropios(bloqueo)).extracting(TurnoAfectado::turnoId)
                .containsExactlyInAnyOrder(pendiente, confirmado, sobreturno);
        assertThat(afectadosPropios(bloqueo)).filteredOn(t -> t.turnoId() == confirmado).singleElement()
                .isEqualTo(new TurnoAfectado(confirmado, DIEZ, ONCE, profesionalA, sillonB));
    }

    @Test
    void bloqueoDeSillonInformaLosTurnosDeEseSillonDeCualquierProfesional() {
        long deA = turno(profesionalA, sillonA, NUEVE, DIEZ, "pendiente", false);
        long deB = turno(profesionalB, sillonA, DIEZ, ONCE, "confirmado", false);
        turno(profesionalA, sillonB, NUEVE, DIEZ, "pendiente", false);

        Bloqueo bloqueo = Bloqueo.deSillon(sillonA, NUEVE, DOCE, MotivoBloqueo.OTRO, null, ADMIN, AHORA);

        assertThat(afectadosPropios(bloqueo)).extracting(TurnoAfectado::turnoId).containsExactly(deA, deB);
    }

    @Test
    void bloqueoDelConsultorioInformaLosTurnosActivosDeTodosLosRecursosOrdenadosPorInicio() {
        long segundo = turno(profesionalB, sillonB, DIEZ, ONCE, "pendiente", false);
        long primero = turno(profesionalA, sillonA, NUEVE, DIEZ, "confirmado", false);
        turno(profesionalA, sillonB, DIEZ, ONCE, "cancelado", false);

        Bloqueo bloqueo = Bloqueo.delConsultorio(NUEVE, DOCE, MotivoBloqueo.FERIADO, null, ADMIN, AHORA);

        assertThat(afectadosPropios(bloqueo)).extracting(TurnoAfectado::turnoId).containsExactly(primero, segundo);
    }

    @Test
    void losTurnosContiguosALaFranjaNoSonAfectados() {
        turno(profesionalA, sillonA, NUEVE, DIEZ, "pendiente", false);
        turno(profesionalA, sillonA, ONCE, DOCE, "pendiente", false);

        Bloqueo bloqueo = Bloqueo.deProfesional(profesionalA, DIEZ, ONCE, MotivoBloqueo.AUSENCIA, null, ADMIN, AHORA);

        assertThat(afectadosPropios(bloqueo)).isEmpty();
    }

    @Test
    void unTurnoQueSoloCruzaUnBordeDeLaFranjaEsAfectado() {
        long cruzaInicio = turno(profesionalA, sillonA, NUEVE, ONCE, "pendiente", false);

        Bloqueo bloqueo = Bloqueo.deProfesional(profesionalA, DIEZ, DOCE, MotivoBloqueo.AUSENCIA, null, ADMIN, AHORA);

        assertThat(afectadosPropios(bloqueo)).extracting(TurnoAfectado::turnoId).containsExactly(cruzaInicio);
    }
}
