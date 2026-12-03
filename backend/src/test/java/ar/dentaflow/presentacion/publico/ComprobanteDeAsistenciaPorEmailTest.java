package ar.dentaflow.presentacion.publico;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ar.dentaflow.aplicacion.turnos.ServicioDeTurnos;
import ar.dentaflow.dominio.auditoria.Actor;
import ar.dentaflow.escenarios.EscenarioDeAgendaJdbc;
import com.icegreen.greenmail.configuration.GreenMailConfiguration;
import com.icegreen.greenmail.junit5.GreenMailExtension;
import com.icegreen.greenmail.util.ServerSetupTest;
import jakarta.mail.Message;
import jakarta.mail.Multipart;
import jakarta.mail.Part;
import jakarta.mail.internet.MimeMessage;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.extension.RegisterExtension;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Spec correo-transaccional (C-30) — "Comprobante al confirmar la asistencia": confirmar desde el enlace manda un solo
 * correo por SMTP (GreenMail en memoria, sin Docker ni credenciales reales) y una falla del proveedor no revierte nada.
 */
@SpringBootTest(properties = {"app.mail.modo=smtp", "app.mail.from=turnos@consultorio-sonrisas.com.ar",
        "spring.mail.host=localhost", "spring.mail.port=3025", "spring.mail.username=prueba-smtp",
        "spring.mail.password=clave-de-prueba", "spring.mail.properties.mail.smtp.auth=true",
        "spring.mail.properties.mail.smtp.starttls.enable=false",
        "spring.mail.properties.mail.smtp.starttls.required=false"})
@AutoConfigureMockMvc
@ActiveProfiles("test")
@ExtendWith(OutputCaptureExtension.class)
class ComprobanteDeAsistenciaPorEmailTest {

    private static final String EMAIL = "paciente-comprobante@example.com";
    private static final String NOMBRE = "NombreReservado";

    @RegisterExtension
    static final GreenMailExtension SMTP = new GreenMailExtension(ServerSetupTest.SMTP)
            .withConfiguration(GreenMailConfiguration.aConfig().withUser("prueba-smtp", "clave-de-prueba"));

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private ServicioDeTurnos turnos;

    private EscenarioDeAgendaJdbc escenario;
    private long turnoId;
    private String token;

    @BeforeEach
    void crearTurnoPendiente() {
        escenario = new EscenarioDeAgendaJdbc(jdbc);
        long profesional = escenario.profesional();
        long prestacion = escenario.prestacion(30);
        escenario.habilitar(profesional, prestacion);
        long paciente = escenario.paciente();
        jdbc.update("UPDATE paciente SET nombre = ?, email = ? WHERE id = ?", NOMBRE, EMAIL, paciente);
        token = escenario.tokenNuevo();
        Instant inicio = Instant.now().truncatedTo(ChronoUnit.HOURS).plus(10, ChronoUnit.DAYS);
        turnoId = escenario.turno(paciente, profesional, escenario.sillon(), prestacion, inicio,
                inicio.plusSeconds(1800), "pendiente", "recepcion", false, escenario.usuario(), token);
    }

    @AfterEach
    void limpiar() {
        escenario.limpiar();
    }

    private void confirmar() throws Exception {
        mockMvc.perform(post("/api/publico/turnos/" + token + "/confirmar").with(pedido -> {
            pedido.setRemoteAddr("192.0.2.77");
            return pedido;
        })).andExpect(status().isOk()).andExpect(jsonPath("$.estado").value("confirmado"));
    }

    private String estadoEnBase() {
        return jdbc.queryForObject("SELECT estado FROM turno WHERE id = ?", String.class, turnoId);
    }

    @Test
    void confirmarMandaUnSoloComprobanteAunqueSeRepita() throws Exception {
        confirmar();
        confirmar();

        MimeMessage[] recibidos = SMTP.getReceivedMessages();
        assertThat(recibidos).hasSize(1);
        assertThat(recibidos[0].getSubject()).isEqualTo("Confirmación de asistencia · DentaFlow");
        assertThat(recibidos[0].getRecipients(Message.RecipientType.TO)).extracting(Object::toString)
                .containsExactly(EMAIL);
        assertThat(textoDe(recibidos[0])).contains("Tu turno quedó confirmado", "/turno/" + token + "/reprogramar",
                "/turno/" + token + "/cancelar", "antes del horario del turno");
    }

    @Test
    void siConfirmaElPersonalNoSaleElComprobante() {
        turnos.confirmar(turnoId, Actor.usuario(escenario.usuario()));

        assertThat(estadoEnBase()).isEqualTo("confirmado");
        assertThat(SMTP.getReceivedMessages()).isEmpty();
    }

    @Test
    void siElProveedorFallaLaConfirmacionQuedaGuardadaYElLogSoloLlevaElTurno(CapturedOutput salida) throws Exception {
        SMTP.stop();

        confirmar();

        assertThat(estadoEnBase()).isEqualTo("confirmado");
        assertThat(salida.getAll()).contains("turno=" + turnoId + ": no se pudo enviar el comprobante de asistencia")
                .doesNotContain(EMAIL, NOMBRE, token);
    }

    /** Texto de todas las partes del mensaje, ya decodificado. */
    private static String textoDe(Part parte) throws Exception {
        Object contenido = parte.getContent();
        if (contenido instanceof Multipart partes) {
            StringBuilder texto = new StringBuilder();
            for (int i = 0; i < partes.getCount(); i++) {
                texto.append(textoDe(partes.getBodyPart(i)));
            }
            return texto.toString();
        }
        return contenido.toString();
    }
}
