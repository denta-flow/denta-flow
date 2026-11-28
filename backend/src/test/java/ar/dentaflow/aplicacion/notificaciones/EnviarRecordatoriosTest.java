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
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

/**
 * Spec recordatorios-turnos — "Un solo recordatorio por turno", "Fallos de envío registrados y reintentados" y
 * "Selección de turnos a recordar" (design D4 y D6), con reloj fijo, H2 y el canal simulado. Sin
 * {@code @Transactional}: la operación hace sus propias transacciones; cada test borra lo suyo. El reloj está en
 * 2031 para no cruzarse con turnos que dejen otros tests.
 */
@SpringBootTest
@ActiveProfiles("test")
class EnviarRecordatoriosTest {

    private static final Instant AHORA = Instant.parse("2031-03-10T12:00:00Z");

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
        Clock relojDeRecordatorios() {
            return Clock.fixed(AHORA, ZoneOffset.UTC);
        }

        @Bean
        @Primary
        EnviadorConGancho enviadorConGancho() {
            return new EnviadorConGancho();
        }
    }

    @Autowired
    private EnviarRecordatorios enviarRecordatorios;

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
        jdbc.update("UPDATE parametro SET valor = '24' WHERE clave = 'recordatorio-horas-antes'");
        escenario.limpiar();
    }

    private long turnoPendiente(Duration desdeAhora) {
        Instant inicio = AHORA.plus(desdeAhora);
        return escenario.turno(escenario.paciente(), escenario.profesional(), escenario.sillon(),
                escenario.prestacion(30), inicio, inicio.plusSeconds(1800), "pendiente", "recepcion", false, usuario,
                escenario.tokenNuevo());
    }

    private String emailDe(long turno) {
        return jdbc.queryForObject("SELECT p.email FROM paciente p JOIN turno t ON t.paciente_id = p.id WHERE t.id = ?",
                String.class, turno);
    }

    private int enviosA(long turno) {
        return enviador.simulado.mensajesPara(emailDe(turno)).size();
    }

    private Map<String, Object> recordatorio(long turno) {
        return jdbc.queryForMap("SELECT estado, intentos, motivo_fallo, enviada_en FROM notificacion "
                + "WHERE turno_id = ? AND tipo = 'recordatorio'", turno);
    }

    private int recordatorios(long turno) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM notificacion WHERE turno_id = ? AND tipo = 'recordatorio'",
                Integer.class, turno);
    }

    private static int entero(Object valor) {
        return ((Number) valor).intValue();
    }

    @Test
    void dosEjecucionesSeguidasEnvianUnSoloEmailYLoRegistranEnviadoConElInstanteDelReloj() {
        long turno = turnoPendiente(Duration.ofHours(23));

        ResumenDeEjecucion primera = enviarRecordatorios.ejecutar();
        ResumenDeEjecucion segunda = enviarRecordatorios.ejecutar();

        assertThat(enviosA(turno)).isEqualTo(1);
        assertThat(recordatorios(turno)).isEqualTo(1);
        Map<String, Object> fila = recordatorio(turno);
        assertThat(fila.get("estado")).isEqualTo("enviada");
        assertThat(entero(fila.get("intentos"))).isEqualTo(1);
        assertThat(((Timestamp) fila.get("enviada_en")).toInstant()).isEqualTo(AHORA);
        assertThat(primera.enviados()).isGreaterThanOrEqualTo(1);
        assertThat(segunda.enviados()).isZero();
    }

    @Test
    void elEmailLlevaLaHoraLocalYLosEnlacesDelTurno() {
        long turno = turnoPendiente(Duration.ofHours(1));
        String token = jdbc.queryForObject("SELECT token_acceso FROM turno WHERE id = ?", String.class, turno);

        enviarRecordatorios.ejecutar();

        MensajeEmail mensaje = enviador.simulado.mensajesPara(emailDe(turno)).get(0);
        assertThat(mensaje.asunto()).contains("10/03/2031 10:00");
        assertThat(mensaje.textoPlano()).contains("/turno/" + token + "/confirmar", "/turno/" + token + "/cancelar");
    }

    @Test
    void noRecuerdaTurnosFueraDeLaVentanaNiConfirmados() {
        long fuera = turnoPendiente(Duration.ofHours(24).plusSeconds(1));
        long confirmado = turnoPendiente(Duration.ofHours(2));
        jdbc.update("UPDATE turno SET estado = 'confirmado' WHERE id = ?", confirmado);

        enviarRecordatorios.ejecutar();

        assertThat(enviosA(fuera)).isZero();
        assertThat(enviosA(confirmado)).isZero();
        assertThat(recordatorios(fuera) + recordatorios(confirmado)).isZero();
    }

    @Test
    void usaLaAntelacionVigenteSinReiniciar() {
        long a40Horas = turnoPendiente(Duration.ofHours(40));
        enviarRecordatorios.ejecutar();
        assertThat(enviosA(a40Horas)).isZero();

        jdbc.update("UPDATE parametro SET valor = '48' WHERE clave = 'recordatorio-horas-antes'");
        enviarRecordatorios.ejecutar();

        assertThat(enviosA(a40Horas)).isEqualTo(1);
    }

    @Test
    void unTurnoConfirmadoEntreLaSeleccionYElEnvioQuedaOmitido() {
        long primero = turnoPendiente(Duration.ofHours(1));
        long segundo = turnoPendiente(Duration.ofHours(2));
        enviador.antesDelProximo = () -> jdbc.update("UPDATE turno SET estado = 'confirmado' WHERE id = ?", segundo);

        enviarRecordatorios.ejecutar();

        assertThat(enviosA(primero)).isEqualTo(1);
        assertThat(enviosA(segundo)).isZero();
        Map<String, Object> fila = recordatorio(segundo);
        assertThat(fila.get("estado")).isEqualTo("omitida");
        assertThat(entero(fila.get("intentos"))).isZero();
    }

    @Test
    void unFalloEnElPrimeroNoImpideElSegundoYSeReintentaEnLaEjecucionSiguiente() {
        long primero = turnoPendiente(Duration.ofHours(1));
        long segundo = turnoPendiente(Duration.ofHours(2));
        enviador.simulado.fallarLasProximas(1, MotivoFallo.CONEXION);

        ResumenDeEjecucion resumen = enviarRecordatorios.ejecutar();

        assertThat(enviosA(primero)).isZero();
        assertThat(enviosA(segundo)).isEqualTo(1);
        assertThat(resumen.fallidos()).isGreaterThanOrEqualTo(1);
        Map<String, Object> fallida = recordatorio(primero);
        assertThat(fallida.get("estado")).isEqualTo("fallida");
        assertThat(entero(fallida.get("intentos"))).isEqualTo(1);
        assertThat(fallida.get("motivo_fallo")).isEqualTo("conexion");

        enviarRecordatorios.ejecutar();

        assertThat(enviosA(primero)).isEqualTo(1);
        Map<String, Object> enviada = recordatorio(primero);
        assertThat(enviada.get("estado")).isEqualTo("enviada");
        assertThat(entero(enviada.get("intentos"))).isEqualTo(2);
        assertThat(enviada.get("motivo_fallo")).isNull();
    }

    @Test
    void conTresIntentosOConFallaPermanenteNoSeReintenta() {
        long agotado = turnoPendiente(Duration.ofHours(1));
        long permanente = turnoPendiente(Duration.ofHours(2));
        insertarRecordatorio(agotado, "fallida", 3, "conexion", AHORA.minusSeconds(3600));
        insertarRecordatorio(permanente, "fallida", 1, "destinatario", AHORA.minusSeconds(3600));

        enviarRecordatorios.ejecutar();

        assertThat(enviosA(agotado) + enviosA(permanente)).isZero();
        assertThat(entero(recordatorio(agotado).get("intentos"))).isEqualTo(3);
        assertThat(recordatorio(permanente).get("estado")).isEqualTo("fallida");
    }

    @Test
    void unEnvioInterrumpidoHaceDieciseisMinutosSeReintentaYCuentaElIntento() {
        long interrumpido = turnoPendiente(Duration.ofHours(1));
        long reciente = turnoPendiente(Duration.ofHours(2));
        insertarRecordatorio(interrumpido, "en_curso", 1, null, AHORA.minus(Duration.ofMinutes(16)));
        insertarRecordatorio(reciente, "en_curso", 1, null, AHORA.minus(Duration.ofMinutes(5)));

        enviarRecordatorios.ejecutar();

        assertThat(enviosA(interrumpido)).isEqualTo(1);
        assertThat(recordatorio(interrumpido).get("estado")).isEqualTo("enviada");
        assertThat(entero(recordatorio(interrumpido).get("intentos"))).isEqualTo(2);
        assertThat(enviosA(reciente)).as("otra ejecución lo está enviando").isZero();
        assertThat(recordatorio(reciente).get("estado")).isEqualTo("en_curso");
    }

    private void insertarRecordatorio(long turno, String estado, int intentos, String motivo, Instant actualizada) {
        jdbc.update("INSERT INTO notificacion (turno_id, tipo, canal, estado, intentos, motivo_fallo, creada_en, "
                        + "actualizada_en) VALUES (?, 'recordatorio', 'email', ?, ?, ?, ?, ?)",
                turno, estado, intentos, motivo, Timestamp.from(actualizada), Timestamp.from(actualizada));
    }
}
