package ar.dentaflow.aplicacion.notificaciones;

import static org.assertj.core.api.Assertions.assertThat;

import ar.dentaflow.dominio.notificaciones.EnviadorDeEmail;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import ar.dentaflow.dominio.notificaciones.MotivoFallo;
import ar.dentaflow.dominio.notificaciones.ResumenDeEjecucion;
import ar.dentaflow.escenarios.EscenarioDeAgendaJdbc;
import ar.dentaflow.infraestructura.email.EnviadorDeEmailSimulado;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

/**
 * Spec recordatorios-turnos — "Segundo aviso si el paciente no confirma", "Un solo segundo aviso por turno" y
 * "Contenido del segundo aviso" (C-22 design D3 a D5), con reloj fijo, H2 y el canal simulado. Sin
 * {@code @Transactional}: la operación hace sus propias transacciones; cada test borra lo suyo. El reloj está en
 * 2032 para no cruzarse con turnos que dejen otros tests. X vale 6 h (valor inicial de {@code V022_1}).
 */
@SpringBootTest
@ActiveProfiles("test")
@ExtendWith(OutputCaptureExtension.class)
class EnviarReintentosDeConfirmacionTest {

    private static final Instant AHORA = Instant.parse("2032-03-10T12:00:00Z");

    /** Canal simulado que puede correr una acción antes de un envío (para cambiar un turno en medio). */
    static class EnviadorConGancho implements EnviadorDeEmail {
        final EnviadorDeEmailSimulado simulado = new EnviadorDeEmailSimulado();
        volatile Runnable antesDelProximo;

        @Override
        public void enviar(MensajeEmail mensaje) {
            Runnable gancho = antesDelProximo;
            antesDelProximo = null;
            if (gancho != null) {
                gancho.run();
            }
            simulado.enviar(mensaje);
        }
    }

    @TestConfiguration
    static class Config {

        @Bean
        @Primary
        Clock relojDeReintentos() {
            return Clock.fixed(AHORA, ZoneOffset.UTC);
        }

        @Bean
        @Primary
        EnviadorConGancho enviadorDeReintentos() {
            return new EnviadorConGancho();
        }
    }

    @Autowired
    private EnviarReintentosDeConfirmacion enviarReintentos;

    @Autowired
    private EnviadorConGancho enviador;

    @Autowired
    private JdbcTemplate jdbc;

    private EscenarioDeAgendaJdbc escenario;
    private long usuario;

    @BeforeEach
    void preparar() {
        escenario = new EscenarioDeAgendaJdbc(jdbc);
        usuario = escenario.usuario();
        enviador.simulado.limpiar();
        enviador.antesDelProximo = null;
    }

    @AfterEach
    void limpiar() {
        jdbc.update("UPDATE parametro SET valor = '6' WHERE clave = 'reintento-confirmacion-horas'");
        escenario.limpiar();
    }

    /** Turno pendiente que empieza en {@code desdeAhora}, con el recordatorio enviado hace {@code recordatorioHace}. */
    private long turnoSinConfirmar(Duration desdeAhora, Duration recordatorioHace) {
        Instant inicio = AHORA.plus(desdeAhora);
        long turno = escenario.turno(escenario.paciente(), escenario.profesional(), escenario.sillon(),
                escenario.prestacion(30), inicio, inicio.plusSeconds(1800), "pendiente", "recepcion", false, usuario,
                escenario.tokenNuevo());
        Timestamp enviado = Timestamp.from(AHORA.minus(recordatorioHace));
        jdbc.update("INSERT INTO notificacion (turno_id, tipo, canal, estado, intentos, creada_en, actualizada_en, "
                + "enviada_en) VALUES (?, 'recordatorio', 'email', 'enviada', 1, ?, ?, ?)", turno, enviado, enviado,
                enviado);
        return turno;
    }

    private String emailDe(long turno) {
        return jdbc.queryForObject("SELECT p.email FROM paciente p JOIN turno t ON t.paciente_id = p.id WHERE t.id = ?",
                String.class, turno);
    }

    private String dniDe(long turno) {
        return jdbc.queryForObject("SELECT p.dni FROM paciente p JOIN turno t ON t.paciente_id = p.id WHERE t.id = ?",
                String.class, turno);
    }

    private int enviosA(long turno) {
        return enviador.simulado.mensajesPara(emailDe(turno)).size();
    }

    private Map<String, Object> reintento(long turno) {
        return jdbc.queryForMap("SELECT estado, intentos, motivo_fallo, enviada_en FROM notificacion "
                + "WHERE turno_id = ? AND tipo = 'reintento'", turno);
    }

    private int reintentos(long turno) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM notificacion WHERE turno_id = ? AND tipo = 'reintento'",
                Integer.class, turno);
    }

    private void insertarReintento(long turno, String estado, int intentos, String motivo, Instant actualizada) {
        jdbc.update("INSERT INTO notificacion (turno_id, tipo, canal, estado, intentos, motivo_fallo, creada_en, "
                        + "actualizada_en) VALUES (?, 'reintento', 'email', ?, ?, ?, ?, ?)",
                turno, estado, intentos, motivo, Timestamp.from(actualizada), Timestamp.from(actualizada));
    }

    private static int entero(Object valor) {
        return ((Number) valor).intValue();
    }

    @Test
    void dosEjecucionesSeguidasEnvianUnSoloSegundoAvisoYLoRegistranEnviado() {
        long turno = turnoSinConfirmar(Duration.ofHours(18), Duration.ofHours(6));

        ResumenDeEjecucion primera = enviarReintentos.ejecutar();
        ResumenDeEjecucion segunda = enviarReintentos.ejecutar();

        assertThat(enviosA(turno)).isEqualTo(1);
        assertThat(reintentos(turno)).isEqualTo(1);
        Map<String, Object> fila = reintento(turno);
        assertThat(fila.get("estado")).isEqualTo("enviada");
        assertThat(entero(fila.get("intentos"))).isEqualTo(1);
        assertThat(((Timestamp) fila.get("enviada_en")).toInstant()).isEqualTo(AHORA);
        assertThat(primera.enviados()).isGreaterThanOrEqualTo(1);
        assertThat(segunda.enviados()).isZero();
    }

    @Test
    void elEmailDiceQueSigueSinConfirmarConLaHoraLocalYLosEnlaces() {
        long turno = turnoSinConfirmar(Duration.ofHours(1), Duration.ofHours(7));
        String token = jdbc.queryForObject("SELECT token_acceso FROM turno WHERE id = ?", String.class, turno);

        enviarReintentos.ejecutar();

        MensajeEmail mensaje = enviador.simulado.mensajesPara(emailDe(turno)).get(0);
        assertThat(mensaje.asunto()).contains("sigue sin confirmar").contains("10/03/2032 10:00");
        assertThat(mensaje.textoPlano()).contains("/turno/" + token + "/confirmar", "/turno/" + token + "/cancelar");
    }

    @Test
    void noEnviaSiTodaviaNoPasaronXHorasNiAlTurnoConfirmado() {
        long reciente = turnoSinConfirmar(Duration.ofHours(18), Duration.ofHours(6).minusSeconds(1));
        long confirmado = turnoSinConfirmar(Duration.ofHours(18), Duration.ofHours(7));
        jdbc.update("UPDATE turno SET estado = 'confirmado' WHERE id = ?", confirmado);

        enviarReintentos.ejecutar();

        assertThat(enviosA(reciente) + enviosA(confirmado)).isZero();
        assertThat(reintentos(reciente) + reintentos(confirmado)).isZero();
    }

    @Test
    void usaElPlazoVigenteSinReiniciar() {
        long turno = turnoSinConfirmar(Duration.ofHours(18), Duration.ofHours(8));
        jdbc.update("UPDATE parametro SET valor = '12' WHERE clave = 'reintento-confirmacion-horas'");
        enviarReintentos.ejecutar();
        assertThat(enviosA(turno)).isZero();

        jdbc.update("UPDATE parametro SET valor = '6' WHERE clave = 'reintento-confirmacion-horas'");
        enviarReintentos.ejecutar();

        assertThat(enviosA(turno)).isEqualTo(1);
    }

    @Test
    void unTurnoConfirmadoEntreLaSeleccionYElEnvioQuedaOmitido() {
        long primero = turnoSinConfirmar(Duration.ofHours(1), Duration.ofHours(7));
        long segundo = turnoSinConfirmar(Duration.ofHours(2), Duration.ofHours(7));
        enviador.antesDelProximo = () -> jdbc.update("UPDATE turno SET estado = 'confirmado' WHERE id = ?", segundo);

        enviarReintentos.ejecutar();

        assertThat(enviosA(primero)).isEqualTo(1);
        assertThat(enviosA(segundo)).isZero();
        Map<String, Object> fila = reintento(segundo);
        assertThat(fila.get("estado")).isEqualTo("omitida");
        assertThat(entero(fila.get("intentos"))).isZero();
    }

    @Test
    void unFalloEnElPrimeroNoImpideElSegundoYSeReintentaEnLaEjecucionSiguiente() {
        long primero = turnoSinConfirmar(Duration.ofHours(1), Duration.ofHours(7));
        long segundo = turnoSinConfirmar(Duration.ofHours(2), Duration.ofHours(7));
        enviador.simulado.fallarLasProximas(1, MotivoFallo.CONEXION);

        ResumenDeEjecucion resumen = enviarReintentos.ejecutar();

        assertThat(enviosA(primero)).isZero();
        assertThat(enviosA(segundo)).isEqualTo(1);
        assertThat(resumen.fallidos()).isGreaterThanOrEqualTo(1);
        Map<String, Object> fallida = reintento(primero);
        assertThat(fallida.get("estado")).isEqualTo("fallida");
        assertThat(entero(fallida.get("intentos"))).isEqualTo(1);

        enviarReintentos.ejecutar();

        assertThat(enviosA(primero)).isEqualTo(1);
        Map<String, Object> enviada = reintento(primero);
        assertThat(enviada.get("estado")).isEqualTo("enviada");
        assertThat(entero(enviada.get("intentos"))).isEqualTo(2);
    }

    @Test
    void conTresIntentosOConFallaPermanenteNoSeReintenta() {
        long agotado = turnoSinConfirmar(Duration.ofHours(1), Duration.ofHours(7));
        long permanente = turnoSinConfirmar(Duration.ofHours(2), Duration.ofHours(7));
        insertarReintento(agotado, "fallida", 3, "conexion", AHORA.minusSeconds(3600));
        insertarReintento(permanente, "fallida", 1, "destinatario", AHORA.minusSeconds(3600));

        enviarReintentos.ejecutar();

        assertThat(enviosA(agotado) + enviosA(permanente)).isZero();
        assertThat(entero(reintento(agotado).get("intentos"))).isEqualTo(3);
        assertThat(reintento(permanente).get("estado")).isEqualTo("fallida");
    }

    @Test
    void losLogsNoTienenEmailNiDniDelPaciente(CapturedOutput salida) {
        long falla = turnoSinConfirmar(Duration.ofHours(1), Duration.ofHours(7));
        enviador.simulado.fallarLasProximas(1, MotivoFallo.DESTINATARIO);

        enviarReintentos.ejecutar();

        assertThat(salida.getAll()).contains("reintentos: seleccionados=")
                .contains("reintento turno=" + falla + " fallido intento=1 motivo=destinatario")
                .doesNotContain(emailDe(falla)).doesNotContain(dniDe(falla));
    }
}
