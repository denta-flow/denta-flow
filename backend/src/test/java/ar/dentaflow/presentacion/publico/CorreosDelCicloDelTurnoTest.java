package ar.dentaflow.presentacion.publico;

import static ar.dentaflow.presentacion.publico.CorreosDePrueba.textoDe;
import static ar.dentaflow.presentacion.publico.CorreosDePrueba.tokenDelEnlace;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ar.dentaflow.aplicacion.turnos.ServicioDeTurnos;
import ar.dentaflow.aplicacion.turnos.SolicitudDeReprogramacion;
import ar.dentaflow.dominio.auditoria.Actor;
import ar.dentaflow.dominio.comun.ZonaHorariaConsultorio;
import ar.dentaflow.escenarios.EscenarioDeAgendaJdbc;
import com.icegreen.greenmail.configuration.GreenMailConfiguration;
import com.icegreen.greenmail.junit5.GreenMailExtension;
import com.icegreen.greenmail.util.ServerSetupTest;
import jakarta.mail.Message;
import jakarta.mail.internet.MimeMessage;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.UUID;
import java.util.stream.Collectors;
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
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * Spec correo-transaccional (C-30) — "Un correo por cada acción sobre el turno": flujo completo por la API pública con
 * un SMTP en memoria (GreenMail, sin Docker ni credenciales reales). Cada paso usa el enlace del último correo recibido.
 */
@SpringBootTest(properties = {"app.mail.modo=smtp", "app.mail.from=turnos@consultorio-sonrisas.com.ar",
        "spring.mail.host=localhost", "spring.mail.port=3025", "spring.mail.username=prueba-smtp",
        "spring.mail.password=clave-de-prueba", "spring.mail.properties.mail.smtp.auth=true",
        "spring.mail.properties.mail.smtp.starttls.enable=false",
        "spring.mail.properties.mail.smtp.starttls.required=false"})
@AutoConfigureMockMvc
@ActiveProfiles("test")
@ExtendWith(OutputCaptureExtension.class)
class CorreosDelCicloDelTurnoTest {

    private static final String EMAIL = "paciente-ciclo@example.com";
    private static final String NOMBRE = "NombreReservado";
    private static final DateTimeFormatter EN_EL_CORREO = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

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
    private long profesional;
    private long sillon;
    private long prestacion;
    private ZonedDateTime original;
    private String ip;

    @BeforeEach
    void preparar() {
        ip = "ciclo-" + UUID.randomUUID();
        escenario = new EscenarioDeAgendaJdbc(jdbc);
        profesional = escenario.profesional();
        sillon = escenario.sillon();
        prestacion = escenario.prestacion(30);
        escenario.habilitar(profesional, prestacion);
        escenario.atiendeTodaLaSemana(profesional);
        original = LocalDate.now(ZonaHorariaConsultorio.ZONA).plusDays(10).atTime(10, 0)
                .atZone(ZonaHorariaConsultorio.ZONA);
    }

    @AfterEach
    void limpiar() {
        escenario.limpiar();
        jdbc.update("DELETE FROM paciente WHERE email = ?", EMAIL);
    }

    /** Una IP por test: el límite anti-abuso admite 5 acciones cada 10 minutos por origen. */
    private MockHttpServletRequestBuilder desdeElCelular(MockHttpServletRequestBuilder pedido) {
        return pedido.with(p -> {
            p.setRemoteAddr(ip);
            return p;
        });
    }

    private void reservar() throws Exception {
        mockMvc.perform(desdeElCelular(post("/api/publico/reservas")).contentType(MediaType.APPLICATION_JSON).content("""
                {"prestacionId": %d, "profesionalId": %d, "inicio": "%s", "aceptaAvisoPrivacidad": true,
                 "paciente": {"dni": "%s", "nombre": "%s", "apellido": "Prueba", "telefono": "0261 555-1234",
                              "email": "%s"}}
                """.formatted(prestacion, profesional, original.toOffsetDateTime(), escenario.dniNuevo(), NOMBRE, EMAIL)))
                .andExpect(status().isCreated());
    }

    private void accion(String token, String accion, String estadoEsperado) throws Exception {
        mockMvc.perform(desdeElCelular(post("/api/publico/turnos/" + token + "/" + accion)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.estado").value(estadoEsperado));
    }

    private void reprogramar(String token, ZonedDateTime destino) throws Exception {
        mockMvc.perform(desdeElCelular(post("/api/publico/turnos/" + token + "/reprogramar"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"inicio\": \"" + destino.toOffsetDateTime() + "\"}")).andExpect(status().isOk());
    }

    private static MimeMessage ultimoDe(int cantidad) throws Exception {
        MimeMessage[] recibidos = SMTP.getReceivedMessages();
        assertThat(recibidos).hasSize(cantidad);
        MimeMessage ultimo = recibidos[cantidad - 1];
        assertThat(ultimo.getRecipients(Message.RecipientType.TO)).extracting(Object::toString).containsExactly(EMAIL);
        return ultimo;
    }

    private long turnoId() {
        return jdbc.queryForObject("SELECT id FROM turno WHERE profesional_id = ?", Long.class, profesional);
    }

    private String estadoEnBase() {
        return jdbc.queryForObject("SELECT estado FROM turno WHERE profesional_id = ?", String.class, profesional);
    }

    @Test
    void reservarConfirmarReprogramarDosVecesYCancelarMandaCincoCorreosConEnlacesQueFuncionan() throws Exception {
        ZonedDateTime primera = original.plusDays(1).withHour(11);
        ZonedDateTime segunda = original.plusDays(2).withHour(15);

        reservar();
        MimeMessage reserva = ultimoDe(1);
        assertThat(reserva.getSubject()).isEqualTo("Reservaste tu turno · DentaFlow");
        assertThat(textoDe(reserva)).contains("Pendiente de confirmación", NOMBRE, "30 minutos", "Laura Ejemplo",
                EN_EL_CORREO.format(original), ">Confirmar turno</a>", ">Reprogramar turno</a>", ">Cancelar turno</a>");

        accion(tokenDelEnlace(reserva, "confirmar"), "confirmar", "confirmado");
        MimeMessage confirmacion = ultimoDe(2);
        assertThat(confirmacion.getSubject()).isEqualTo("Confirmación de asistencia · DentaFlow");
        assertThat(textoDe(confirmacion)).contains("Asistencia confirmada", EN_EL_CORREO.format(original))
                .doesNotContain("/confirmar");

        reprogramar(tokenDelEnlace(confirmacion, "reprogramar"), primera);
        MimeMessage reprogramacion1 = ultimoDe(3);
        assertThat(reprogramacion1.getSubject()).isEqualTo("Turno reprogramado · DentaFlow");
        assertThat(textoDe(reprogramacion1)).contains(EN_EL_CORREO.format(primera), "Horario anterior",
                EN_EL_CORREO.format(original), ">Reprogramar nuevamente</a>", ">Cancelar turno</a>");

        reprogramar(tokenDelEnlace(reprogramacion1, "reprogramar"), segunda);
        MimeMessage reprogramacion2 = ultimoDe(4);
        assertThat(reprogramacion2.getSubject()).isEqualTo("Turno reprogramado · DentaFlow");
        assertThat(textoDe(reprogramacion2)).contains(EN_EL_CORREO.format(segunda), EN_EL_CORREO.format(primera))
                .doesNotContain(EN_EL_CORREO.format(original));

        String token = tokenDelEnlace(reprogramacion2, "cancelar");
        mockMvc.perform(desdeElCelular(get("/api/publico/turnos/" + token))).andExpect(status().isOk())
                .andExpect(jsonPath("$.situacion").value("VIGENTE"));
        accion(token, "cancelar", "cancelado");
        MimeMessage cancelacion = ultimoDe(5);
        assertThat(cancelacion.getSubject()).isEqualTo("Turno cancelado · DentaFlow");
        assertThat(textoDe(cancelacion)).contains("Turno cancelado", EN_EL_CORREO.format(segunda),
                ">Reservar un nuevo turno</a>", "http://localhost:5173/reservar").doesNotContain("/turno/");
    }

    @Test
    void repetirLaMismaReprogramacionOCancelacionNoDuplicaElCorreo() throws Exception {
        reservar();
        String token = tokenDelEnlace(ultimoDe(1), "reprogramar");

        reprogramar(token, original.plusDays(1));
        reprogramar(token, original.plusDays(1));
        MimeMessage aviso = ultimoDe(2);
        assertThat(textoDe(aviso)).contains("Pendiente de confirmación", ">Confirmar turno</a>");

        accion(token, "cancelar", "cancelado");
        mockMvc.perform(desdeElCelular(post("/api/publico/turnos/" + token + "/cancelar")))
                .andExpect(status().isConflict());
        ultimoDe(3);
    }

    @Test
    void cambiarSoloElSillonNoAvisaAlPaciente() throws Exception {
        reservar();

        turnos.reprogramar(turnoId(), new SolicitudDeReprogramacion(original.toInstant(), profesional,
                escenario.sillon()), Actor.usuario(escenario.usuario()));

        ultimoDe(1);
    }

    @Test
    void siReprogramaOCancelaElPersonalElPacienteTambienSeEntera() throws Exception {
        reservar();
        Actor recepcion = Actor.usuario(escenario.usuario());
        Instant destino = original.plusDays(1).toInstant();

        turnos.reprogramar(turnoId(), new SolicitudDeReprogramacion(destino, profesional, sillon), recepcion);
        assertThat(ultimoDe(2).getSubject()).isEqualTo("Turno reprogramado · DentaFlow");

        turnos.cancelar(turnoId(), recepcion);
        assertThat(ultimoDe(3).getSubject()).isEqualTo("Turno cancelado · DentaFlow");
    }

    @Test
    void siElProveedorFallaElCambioQuedaGuardadoYElLogSoloLlevaElTurno(CapturedOutput salida) throws Exception {
        reservar();
        String token = tokenDelEnlace(ultimoDe(1), "reprogramar");
        long turnoId = turnoId();
        SMTP.stop();

        reprogramar(token, original.plusDays(1));
        accion(token, "cancelar", "cancelado");

        assertThat(estadoEnBase()).isEqualTo("cancelado");
        // GreenMail registra los destinatarios en su propio log: solo interesan los de la aplicación.
        String deLaAplicacion = salida.getAll().lines().filter(linea -> !linea.contains("icegreen"))
                .collect(Collectors.joining(System.lineSeparator()));
        assertThat(deLaAplicacion)
                .contains("turno=" + turnoId + ": no se pudo enviar el aviso de reprogramación")
                .contains("turno=" + turnoId + ": no se pudo enviar el aviso de cancelación")
                .doesNotContain(EMAIL, NOMBRE, token);
    }
}
