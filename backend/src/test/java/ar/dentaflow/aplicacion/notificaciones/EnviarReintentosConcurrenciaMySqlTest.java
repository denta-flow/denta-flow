package ar.dentaflow.aplicacion.notificaciones;

import static org.assertj.core.api.Assertions.assertThat;

import ar.dentaflow.dominio.notificaciones.EnviadorDeEmail;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import ar.dentaflow.dominio.notificaciones.ResumenDeEjecucion;
import ar.dentaflow.escenarios.EscenarioDeAgendaJdbc;
import java.time.LocalDateTime;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

/**
 * Spec recordatorios-turnos — "Un solo segundo aviso por turno", escenario "Dos ejecuciones simultáneas" (C-22
 * design D3), contra MySQL 8 real (perfil {@code it-mysql}): dos hilos ejecutan a la vez con 5 turnos pendientes
 * cuyo recordatorio salió hace 7 h, incluido uno con un segundo aviso fallido, y cada turno recibe exactamente un
 * envío. Hace commit: borra lo suyo al terminar. El reloj está en 2033 para no cruzarse con datos de la base local.
 */
@Tag("mysql")
@SpringBootTest
@ActiveProfiles("it-mysql")
class EnviarReintentosConcurrenciaMySqlTest {

    private static final Instant AHORA = Instant.parse("2033-05-04T12:00:00Z");

    /** Cuenta los envíos por destinatario y demora cada uno para que las dos ejecuciones se pisen. */
    static class EnviadorQueCuenta implements EnviadorDeEmail {
        final Map<String, Integer> envios = new ConcurrentHashMap<>();

        @Override
        public void enviar(MensajeEmail mensaje) {
            envios.merge(mensaje.destinatario(), 1, Integer::sum);
            try {
                Thread.sleep(30);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }
    }

    @TestConfiguration
    static class Config {

        @Bean
        @Primary
        Clock relojDeConcurrenciaDeReintentos() {
            return Clock.fixed(AHORA, ZoneOffset.UTC);
        }

        @Bean
        @Primary
        EnviadorQueCuenta enviadorQueCuentaReintentos() {
            return new EnviadorQueCuenta();
        }
    }

    @Autowired
    private EnviarReintentosDeConfirmacion enviarReintentos;

    @Autowired
    private EnviadorQueCuenta enviador;

    @Autowired
    private JdbcTemplate jdbc;

    private EscenarioDeAgendaJdbc escenario;
    private final List<String> emails = new ArrayList<>();

    @BeforeEach
    void preparar() {
        escenario = new EscenarioDeAgendaJdbc(jdbc);
        enviador.envios.clear();
        emails.clear();
        long usuario = escenario.usuario();
        for (int i = 1; i <= 5; i++) {
            long paciente = escenario.paciente();
            Instant inicio = AHORA.plus(Duration.ofHours(i));
            long turno = escenario.turno(paciente, escenario.profesional(), escenario.sillon(),
                    escenario.prestacion(30), inicio, inicio.plusSeconds(1800), "pendiente", "recepcion", false,
                    usuario, escenario.tokenNuevo());
            // Por JDBC, MySQL convierte un Timestamp con la zona de la JVM; un LocalDateTime en UTC va tal cual,
            // igual que lo escribe Hibernate (hibernate.jdbc.time_zone=UTC).
            jdbc.update("UPDATE turno SET inicio = ?, fin = ? WHERE id = ?", utc(inicio), utc(inicio.plusSeconds(1800)),
                    turno);
            emails.add(jdbc.queryForObject("SELECT email FROM paciente WHERE id = ?", String.class, paciente));
            LocalDateTime recordatorio = utc(AHORA.minus(Duration.ofHours(7)));
            jdbc.update("INSERT INTO notificacion (turno_id, tipo, canal, estado, intentos, creada_en, "
                    + "actualizada_en, enviada_en) VALUES (?, 'recordatorio', 'email', 'enviada', 1, ?, ?, ?)", turno,
                    recordatorio, recordatorio, recordatorio);
            if (i == 5) {
                LocalDateTime antes = utc(AHORA.minusSeconds(3600));
                jdbc.update("INSERT INTO notificacion (turno_id, tipo, canal, estado, intentos, motivo_fallo, "
                        + "creada_en, actualizada_en) VALUES (?, 'reintento', 'email', 'fallida', 1, 'conexion', "
                        + "?, ?)", turno, antes, antes);
            }
        }
    }

    private static LocalDateTime utc(Instant instante) {
        return LocalDateTime.ofInstant(instante, ZoneOffset.UTC);
    }

    @AfterEach
    void limpiar() {
        escenario.limpiar();
    }

    @RepeatedTest(5)
    void dosEjecucionesALaVezEnvianUnSoloSegundoAvisoPorTurno() throws Exception {
        CountDownLatch salida = new CountDownLatch(1);
        ExecutorService hilos = Executors.newFixedThreadPool(2);
        ResumenDeEjecucion a;
        ResumenDeEjecucion b;
        try {
            Future<ResumenDeEjecucion> primera = hilos.submit(() -> {
                salida.await();
                return enviarReintentos.ejecutar();
            });
            Future<ResumenDeEjecucion> segunda = hilos.submit(() -> {
                salida.await();
                return enviarReintentos.ejecutar();
            });
            salida.countDown();
            a = primera.get(60, TimeUnit.SECONDS);
            b = segunda.get(60, TimeUnit.SECONDS);
        } finally {
            hilos.shutdownNow();
        }

        for (String email : emails) {
            assertThat(enviador.envios.getOrDefault(email, 0)).as("envíos al paciente de un turno").isEqualTo(1);
        }
        assertThat(a.fallidos() + b.fallidos()).isZero();
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM notificacion n JOIN turno t ON t.id = n.turno_id "
                + "WHERE n.tipo = 'reintento' AND n.estado = 'enviada' AND t.inicio > ? AND t.inicio <= ?",
                Integer.class, utc(AHORA), utc(AHORA.plus(Duration.ofHours(24)))))
                .isEqualTo(5);
    }
}
