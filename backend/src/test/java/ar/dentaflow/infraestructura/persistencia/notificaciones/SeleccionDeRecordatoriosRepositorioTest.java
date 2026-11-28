package ar.dentaflow.infraestructura.persistencia.notificaciones;

import static org.assertj.core.api.Assertions.assertThat;

import ar.dentaflow.dominio.notificaciones.CandidatoARecordatorio;
import ar.dentaflow.dominio.notificaciones.EstadoNotificacion;
import ar.dentaflow.dominio.notificaciones.MotivoFallo;
import ar.dentaflow.dominio.notificaciones.NotificacionRepositorio;
import ar.dentaflow.escenarios.EscenarioDeAgendaJdbc;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

/**
 * Spec recordatorios-turnos — "Selección de turnos a recordar" (design D3): con el reloj en
 * {@code 2026-12-01T12:00:00Z} y 24 h de antelación, la ventana es {@code (12:00 del 1/12, 12:00 del 2/12]}. La
 * consulta trae los turnos sin recordatorio y los que tienen uno {@code fallida} o {@code en_curso} con intentos
 * disponibles; si corresponde reintentarlo lo decide {@code PoliticaDeRecordatorio}.
 */
@DataJpaTest
@ActiveProfiles("test")
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class SeleccionDeRecordatoriosRepositorioTest {

    private static final Instant DESDE = Instant.parse("2026-12-01T12:00:00Z");
    private static final Instant HASTA = Instant.parse("2026-12-02T12:00:00Z");
    private static final Instant DENTRO = Instant.parse("2026-12-02T11:00:00Z");

    @Autowired
    private NotificacionRepositorio notificaciones;

    @Autowired
    private JdbcTemplate jdbc;

    private EscenarioDeAgendaJdbc escenario;
    private long usuario;

    @BeforeEach
    void preparar() {
        escenario = new EscenarioDeAgendaJdbc(jdbc);
        usuario = escenario.usuario();
    }

    private long turno(Instant inicio, String estado) {
        return escenario.turno(escenario.paciente(), escenario.profesional(), escenario.sillon(),
                escenario.prestacion(30), inicio, inicio.plusSeconds(1800), estado, "recepcion", false, usuario,
                escenario.tokenNuevo());
    }

    private void notificacion(long turno, String tipo, String estado, int intentos, String motivo,
            Instant actualizada) {
        jdbc.update("INSERT INTO notificacion (turno_id, tipo, canal, estado, intentos, motivo_fallo, creada_en, "
                        + "actualizada_en, enviada_en) VALUES (?, ?, 'email', ?, ?, ?, ?, ?, ?)",
                turno, tipo, estado, intentos, motivo, Timestamp.from(actualizada), Timestamp.from(actualizada),
                estado.equals("enviada") ? Timestamp.from(actualizada) : null);
    }

    private List<Long> seleccionados() {
        return notificaciones.candidatosARecordatorio(DESDE, HASTA).stream()
                .map(CandidatoARecordatorio::turnoId).toList();
    }

    @Test
    void traeSoloLosTurnosPendientesDentroDeLaVentana() {
        long dentro = turno(DENTRO, "pendiente");
        long borde = turno(HASTA, "pendiente");
        long fuera = turno(HASTA.plusSeconds(1), "pendiente");
        long empiezaAhora = turno(DESDE, "pendiente");
        long yaEmpezado = turno(DESDE.minusSeconds(600), "pendiente");

        assertThat(seleccionados()).contains(dentro, borde).doesNotContain(fuera, empiezaAhora, yaEmpezado);
    }

    @Test
    void noTraeTurnosEnOtroEstado() {
        List<Long> otros = List.of(turno(DENTRO, "confirmado"), turno(DENTRO, "cancelado"), turno(DENTRO, "asistio"),
                turno(DENTRO, "ausente"), turno(DENTRO, "ausente_con_aviso"));

        assertThat(seleccionados()).doesNotContainAnyElementsOf(otros);
    }

    @Test
    void noTraeTurnosDePacientesAnonimizados() {
        long paciente = escenario.paciente();
        long turno = escenario.turno(paciente, escenario.profesional(), escenario.sillon(), escenario.prestacion(30),
                DENTRO, DENTRO.plusSeconds(1800), "pendiente", "recepcion", false, usuario, escenario.tokenNuevo());
        jdbc.update("UPDATE paciente SET dni = NULL, anonimizado_en = ?, anonimizado_por = ? WHERE id = ?",
                Timestamp.from(DESDE), usuario, paciente);

        assertThat(seleccionados()).doesNotContain(turno);
    }

    @Test
    void segunLaNotificacionDeRecordatorioQueYaTenga() {
        long sinNada = turno(DENTRO, "pendiente");
        long conConfirmacion = turno(DENTRO, "pendiente");
        notificacion(conConfirmacion, "confirmacion", "enviada", 1, null, DESDE);
        long enviado = turno(DENTRO, "pendiente");
        notificacion(enviado, "recordatorio", "enviada", 1, null, DESDE);
        long omitido = turno(DENTRO, "pendiente");
        notificacion(omitido, "recordatorio", "omitida", 0, null, DESDE);
        long fallidoReintentable = turno(DENTRO, "pendiente");
        notificacion(fallidoReintentable, "recordatorio", "fallida", 1, "conexion", DESDE.minusSeconds(900));
        long fallidoAgotado = turno(DENTRO, "pendiente");
        notificacion(fallidoAgotado, "recordatorio", "fallida", 3, "conexion", DESDE.minusSeconds(900));
        long enCursoAgotado = turno(DENTRO, "pendiente");
        notificacion(enCursoAgotado, "recordatorio", "en_curso", 3, null, DESDE.minusSeconds(3600));
        long enCurso = turno(DENTRO, "pendiente");
        notificacion(enCurso, "recordatorio", "en_curso", 1, null, DESDE.minusSeconds(960));

        List<CandidatoARecordatorio> candidatos = notificaciones.candidatosARecordatorio(DESDE, HASTA);

        assertThat(candidatos).extracting(CandidatoARecordatorio::turnoId)
                .contains(sinNada, conConfirmacion, fallidoReintentable, enCurso)
                .doesNotContain(enviado, omitido, fallidoAgotado, enCursoAgotado);
        CandidatoARecordatorio nuevo = buscar(candidatos, sinNada);
        assertThat(nuevo.notificacionId()).isNull();
        assertThat(nuevo.inicio()).isEqualTo(DENTRO);
        assertThat(buscar(candidatos, conConfirmacion).notificacionId()).as("la confirmación no cuenta").isNull();
        CandidatoARecordatorio fallido = buscar(candidatos, fallidoReintentable);
        assertThat(fallido.notificacionId()).isNotNull();
        assertThat(fallido.estado()).isEqualTo(EstadoNotificacion.FALLIDA);
        assertThat(fallido.intentos()).isEqualTo(1);
        assertThat(fallido.motivo()).isEqualTo(MotivoFallo.CONEXION);
        assertThat(fallido.actualizadaEn()).isEqualTo(DESDE.minusSeconds(900));
        assertThat(buscar(candidatos, enCurso).estado()).isEqualTo(EstadoNotificacion.EN_CURSO);
    }

    @Test
    void ordenaPorInicio() {
        long despues = turno(DENTRO, "pendiente");
        long antes = turno(DENTRO.minusSeconds(3600), "pendiente");

        List<Long> ids = seleccionados();
        assertThat(ids.indexOf(antes)).isLessThan(ids.indexOf(despues));
    }

    private static CandidatoARecordatorio buscar(List<CandidatoARecordatorio> candidatos, long turno) {
        return candidatos.stream().filter(c -> c.turnoId() == turno).findFirst().orElseThrow();
    }
}
