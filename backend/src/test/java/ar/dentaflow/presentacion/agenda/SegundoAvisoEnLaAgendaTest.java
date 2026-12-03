package ar.dentaflow.presentacion.agenda;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ar.dentaflow.aplicacion.notificaciones.EnviarReintentosDeConfirmacion;
import ar.dentaflow.aplicacion.usuarios.ServicioDeUsuarios;
import ar.dentaflow.dominio.comun.ZonaHorariaConsultorio;
import ar.dentaflow.dominio.usuarios.Rol;
import ar.dentaflow.escenarios.EscenarioDeAgendaJdbc;
import ar.dentaflow.infraestructura.email.EnviadorDeEmailSimulado;
import ar.dentaflow.infraestructura.seguridad.EmisorDeTokensJwt;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/**
 * C-22 de punta a punta (Flujo 2 paso 4, US-033), con el reloj real, H2 y el canal simulado: un turno pendiente
 * cuyo recordatorio salió hace 7 h recibe el segundo aviso, la agenda lo marca {@code sinConfirmar}, el paciente
 * confirma con el enlace del email y la alerta desaparece. Sin {@code @Transactional}: cada paso hace commit; el test
 * borra sus turnos al terminar.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SegundoAvisoEnLaAgendaTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private EnviarReintentosDeConfirmacion enviarReintentos;

    @Autowired
    private EnviadorDeEmailSimulado enviador;

    @Autowired
    private ServicioDeUsuarios usuarios;

    @Autowired
    private EmisorDeTokensJwt emisor;

    private EscenarioDeAgendaJdbc escenario;
    private long turno;
    private String token;
    private String email;
    private LocalDate dia;

    @BeforeEach
    void preparar() {
        escenario = new EscenarioDeAgendaJdbc(jdbc);
        long paciente = escenario.paciente();
        token = escenario.tokenNuevo();
        dia = LocalDate.now(ZonaHorariaConsultorio.ZONA).plusDays(10);
        Instant inicio = LocalDateTime.of(dia, LocalTime.of(10, 0)).atZone(ZonaHorariaConsultorio.ZONA).toInstant();
        turno = escenario.turno(paciente, escenario.profesional(), escenario.sillon(), escenario.prestacion(30), inicio,
                inicio.plusSeconds(1800), "pendiente", "recepcion", false, escenario.usuario(), token);
        Timestamp enviado = Timestamp.from(Instant.now().minus(Duration.ofHours(7)));
        jdbc.update("INSERT INTO notificacion (turno_id, tipo, canal, estado, intentos, creada_en, actualizada_en, "
                + "enviada_en) VALUES (?, 'recordatorio', 'email', 'enviada', 1, ?, ?, ?)", turno, enviado, enviado,
                enviado);
        email = jdbc.queryForObject("SELECT email FROM paciente WHERE id = ?", String.class, paciente);
        enviador.limpiar();
    }

    @AfterEach
    void limpiar() {
        escenario.limpiar();
    }

    private String recepcion() {
        String correo = "recepcion-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
        long id = usuarios.crear(correo, "contrasena-valida", Rol.RECEPCION, null).usuario().getId();
        return "Bearer " + emisor.emitir(id).token();
    }

    private String jsonPathDelTurno() {
        return "$[?(@.id == " + turno + ")].sinConfirmar";
    }

    @Test
    void elSegundoAvisoAlertaEnLaAgendaYLaAlertaSeVaCuandoElPacienteConfirma() throws Exception {
        String recepcion = recepcion();
        mockMvc.perform(get("/api/agenda/turnos").param("desde", dia.toString()).param("hasta", dia.toString())
                        .header(HttpHeaders.AUTHORIZATION, recepcion))
                .andExpect(status().isOk())
                .andExpect(jsonPath(jsonPathDelTurno()).value(false));

        enviarReintentos.ejecutar();

        assertThat(enviador.mensajesPara(email)).hasSize(1);
        assertThat(enviador.mensajesPara(email).get(0).asunto()).contains("sigue sin confirmar");
        mockMvc.perform(get("/api/agenda/turnos").param("desde", dia.toString()).param("hasta", dia.toString())
                        .header(HttpHeaders.AUTHORIZATION, recepcion))
                .andExpect(status().isOk())
                .andExpect(jsonPath(jsonPathDelTurno()).value(true));

        mockMvc.perform(post("/api/publico/turnos/" + token + "/confirmar").with(pedido -> {
            pedido.setRemoteAddr("192.0.2.22");
            return pedido;
        })).andExpect(status().isOk());

        mockMvc.perform(get("/api/agenda/turnos").param("desde", dia.toString()).param("hasta", dia.toString())
                        .header(HttpHeaders.AUTHORIZATION, recepcion))
                .andExpect(status().isOk())
                .andExpect(jsonPath(jsonPathDelTurno()).value(false));
        enviarReintentos.ejecutar();
        assertThat(enviador.mensajesPara(email)).filteredOn(m -> m.asunto().contains("sigue sin confirmar"))
                .as("no se repite").hasSize(1);
    }
}
