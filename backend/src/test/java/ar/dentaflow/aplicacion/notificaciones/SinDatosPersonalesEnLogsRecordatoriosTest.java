package ar.dentaflow.aplicacion.notificaciones;

import static org.assertj.core.api.Assertions.assertThat;

import ar.dentaflow.dominio.notificaciones.MotivoFallo;
import ar.dentaflow.escenarios.EscenarioDeAgendaJdbc;
import ar.dentaflow.infraestructura.email.EnviadorDeEmailSimulado;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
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
 * Spec recordatorios-turnos y Ley 25.326 (design D6): ni el resumen ni los avisos de falla de los recordatorios
 * muestran el email, el nombre, el teléfono ni los enlaces con el token del paciente; solo ids, intentos y motivo.
 */
@SpringBootTest
@ActiveProfiles("test")
@ExtendWith(OutputCaptureExtension.class)
class SinDatosPersonalesEnLogsRecordatoriosTest {

    private static final Instant AHORA = Instant.parse("2031-07-15T12:00:00Z");

    @TestConfiguration
    static class RelojFijo {

        @Bean
        @Primary
        Clock relojDeLogsDeRecordatorios() {
            return Clock.fixed(AHORA, ZoneOffset.UTC);
        }
    }

    @Autowired
    private EnviarRecordatorios enviarRecordatorios;

    @Autowired
    private EnviadorDeEmailSimulado enviador;

    @Autowired
    private JdbcTemplate jdbc;

    private EscenarioDeAgendaJdbc escenario;
    private long usuario;

    @BeforeEach
    void preparar() {
        escenario = new EscenarioDeAgendaJdbc(jdbc);
        usuario = escenario.usuario();
        enviador.limpiar();
    }

    @AfterEach
    void limpiar() {
        enviador.limpiar();
        escenario.limpiar();
    }

    private long turno(Duration desdeAhora) {
        Instant inicio = AHORA.plus(desdeAhora);
        return escenario.turno(escenario.paciente(), escenario.profesional(), escenario.sillon(),
                escenario.prestacion(30), inicio, inicio.plusSeconds(1800), "pendiente", "recepcion", false, usuario,
                escenario.tokenNuevo());
    }

    private void assertSinDatosPersonales(CapturedOutput salida, long... turnos) {
        String todo = salida.getAll();
        for (long turno : turnos) {
            String email = jdbc.queryForObject(
                    "SELECT p.email FROM paciente p JOIN turno t ON t.paciente_id = p.id WHERE t.id = ?", String.class,
                    turno);
            String token = jdbc.queryForObject("SELECT token_acceso FROM turno WHERE id = ?", String.class, turno);
            assertThat(todo).doesNotContain(email).doesNotContain(token);
        }
        assertThat(todo).doesNotContain("Ana Ejemplo").doesNotContain("Ejemplo").doesNotContain("1155550000")
                .doesNotContain("/turno/").doesNotContain("@example.com");
    }

    @Test
    void elResumenYLosAvisosDeFallaSoloLlevanIdsIntentosYMotivo(CapturedOutput salida) {
        long falla = turno(Duration.ofHours(1));
        long sale = turno(Duration.ofHours(2));
        enviador.fallarLasProximas(1, MotivoFallo.DESTINATARIO);

        enviarRecordatorios.ejecutar();

        assertThat(salida.getAll()).contains("recordatorios: seleccionados=")
                .contains("recordatorio turno=" + falla + " fallido intento=1 motivo=destinatario");
        assertSinDatosPersonales(salida, falla, sale);
    }

    @Test
    void unaEjecucionSinNadaQueEnviarTampocoMuestraDatos(CapturedOutput salida) {
        long confirmado = turno(Duration.ofHours(3));
        jdbc.update("UPDATE turno SET estado = 'confirmado' WHERE id = ?", confirmado);

        enviarRecordatorios.ejecutar();

        assertThat(salida.getAll()).contains("recordatorios: seleccionados=");
        assertSinDatosPersonales(salida, confirmado);
    }
}
