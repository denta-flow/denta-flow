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
 * Spec recordatorios-turnos — "Segundo aviso si el paciente no confirma" (C-22 design D4): con el reloj en
 * {@code 2026-12-01T18:00:00Z} y X = 6 h, el límite es {@code 2026-12-01T12:00:00Z}. La consulta trae los turnos
 * pendientes, sin empezar, de pacientes no anonimizados, con el recordatorio {@code enviada} hasta el límite, sin
 * segundo aviso o con uno {@code fallida} o {@code en_curso} con intentos disponibles.
 */
@DataJpaTest
@ActiveProfiles("test")
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class SeleccionDeReintentosRepositorioTest {

    private static final Instant AHORA = Instant.parse("2026-12-01T18:00:00Z");
    private static final Instant LIMITE = Instant.parse("2026-12-01T12:00:00Z");
    private static final Instant INICIO = Instant.parse("2026-12-02T12:00:00Z");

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

    private void notificacion(long turno, String tipo, String estado, int intentos, String motivo, Instant cuando) {
        jdbc.update("INSERT INTO notificacion (turno_id, tipo, canal, estado, intentos, motivo_fallo, creada_en, "
                        + "actualizada_en, enviada_en) VALUES (?, ?, 'email', ?, ?, ?, ?, ?, ?)",
                turno, tipo, estado, intentos, motivo, Timestamp.from(cuando), Timestamp.from(cuando),
                estado.equals("enviada") ? Timestamp.from(cuando) : null);
    }

    /** Turno pendiente con el recordatorio enviado en {@code enviadoEn}. */
    private long conRecordatorio(Instant inicio, String estado, Instant enviadoEn) {
        long turno = turno(inicio, estado);
        notificacion(turno, "recordatorio", "enviada", 1, null, enviadoEn);
        return turno;
    }

    private List<CandidatoARecordatorio> candidatos() {
        return notificaciones.candidatosAReintento(AHORA, LIMITE);
    }

    private List<Long> seleccionados() {
        return candidatos().stream().map(CandidatoARecordatorio::turnoId).toList();
    }

    @Test
    void traeLosPendientesCuyoRecordatorioSeEnvioHastaElLimite() {
        long enElLimite = conRecordatorio(INICIO, "pendiente", LIMITE);
        long antes = conRecordatorio(INICIO, "pendiente", LIMITE.minusSeconds(3600));
        long sinCumplirX = conRecordatorio(INICIO, "pendiente", LIMITE.plusSeconds(1));

        assertThat(seleccionados()).contains(enElLimite, antes).doesNotContain(sinCumplirX);
    }

    @Test
    void noTraeTurnosEnOtroEstadoNiYaEmpezados() {
        List<Long> otros = List.of(conRecordatorio(INICIO, "confirmado", LIMITE),
                conRecordatorio(INICIO, "cancelado", LIMITE), conRecordatorio(INICIO, "asistio", LIMITE),
                conRecordatorio(INICIO, "ausente", LIMITE), conRecordatorio(INICIO, "ausente_con_aviso", LIMITE),
                conRecordatorio(AHORA, "pendiente", LIMITE), conRecordatorio(AHORA.minusSeconds(600), "pendiente",
                        LIMITE));

        assertThat(seleccionados()).doesNotContainAnyElementsOf(otros);
    }

    @Test
    void noTraeTurnosSinRecordatorioEnviado() {
        long sinRecordatorio = turno(INICIO, "pendiente");
        long soloConfirmacion = turno(INICIO, "pendiente");
        notificacion(soloConfirmacion, "confirmacion", "enviada", 1, null, LIMITE);
        long recordatorioFallido = turno(INICIO, "pendiente");
        notificacion(recordatorioFallido, "recordatorio", "fallida", 3, "conexion", LIMITE);
        long recordatorioOmitido = turno(INICIO, "pendiente");
        notificacion(recordatorioOmitido, "recordatorio", "omitida", 0, null, LIMITE);

        assertThat(seleccionados())
                .doesNotContain(sinRecordatorio, soloConfirmacion, recordatorioFallido, recordatorioOmitido);
    }

    @Test
    void noTraeTurnosDePacientesAnonimizados() {
        long paciente = escenario.paciente();
        long turno = escenario.turno(paciente, escenario.profesional(), escenario.sillon(), escenario.prestacion(30),
                INICIO, INICIO.plusSeconds(1800), "pendiente", "recepcion", false, usuario, escenario.tokenNuevo());
        notificacion(turno, "recordatorio", "enviada", 1, null, LIMITE);
        jdbc.update("UPDATE paciente SET dni = NULL, anonimizado_en = ?, anonimizado_por = ? WHERE id = ?",
                Timestamp.from(LIMITE), usuario, paciente);

        assertThat(seleccionados()).doesNotContain(turno);
    }

    @Test
    void segunElSegundoAvisoQueYaTenga() {
        long sinReintento = conRecordatorio(INICIO, "pendiente", LIMITE);
        long enviado = conRecordatorio(INICIO, "pendiente", LIMITE);
        notificacion(enviado, "reintento", "enviada", 1, null, AHORA.minusSeconds(900));
        long omitido = conRecordatorio(INICIO, "pendiente", LIMITE);
        notificacion(omitido, "reintento", "omitida", 0, null, AHORA.minusSeconds(900));
        long fallidoReintentable = conRecordatorio(INICIO, "pendiente", LIMITE);
        notificacion(fallidoReintentable, "reintento", "fallida", 1, "conexion", AHORA.minusSeconds(900));
        long fallidoAgotado = conRecordatorio(INICIO, "pendiente", LIMITE);
        notificacion(fallidoAgotado, "reintento", "fallida", 3, "conexion", AHORA.minusSeconds(900));
        long enCurso = conRecordatorio(INICIO, "pendiente", LIMITE);
        notificacion(enCurso, "reintento", "en_curso", 1, null, AHORA.minusSeconds(960));

        List<CandidatoARecordatorio> candidatos = candidatos();

        assertThat(candidatos).extracting(CandidatoARecordatorio::turnoId)
                .contains(sinReintento, fallidoReintentable, enCurso)
                .doesNotContain(enviado, omitido, fallidoAgotado);
        CandidatoARecordatorio nuevo = buscar(candidatos, sinReintento);
        assertThat(nuevo.notificacionId()).as("el recordatorio no cuenta como segundo aviso").isNull();
        assertThat(nuevo.inicio()).isEqualTo(INICIO);
        CandidatoARecordatorio fallido = buscar(candidatos, fallidoReintentable);
        assertThat(fallido.estado()).isEqualTo(EstadoNotificacion.FALLIDA);
        assertThat(fallido.intentos()).isEqualTo(1);
        assertThat(fallido.motivo()).isEqualTo(MotivoFallo.CONEXION);
        assertThat(buscar(candidatos, enCurso).estado()).isEqualTo(EstadoNotificacion.EN_CURSO);
    }

    @Test
    void ordenaPorInicio() {
        long despues = conRecordatorio(INICIO, "pendiente", LIMITE);
        long antes = conRecordatorio(INICIO.minusSeconds(3600), "pendiente", LIMITE);

        List<Long> ids = seleccionados();
        assertThat(ids.indexOf(antes)).isLessThan(ids.indexOf(despues));
    }

    private static CandidatoARecordatorio buscar(List<CandidatoARecordatorio> candidatos, long turno) {
        return candidatos.stream().filter(c -> c.turnoId() == turno).findFirst().orElseThrow();
    }
}
