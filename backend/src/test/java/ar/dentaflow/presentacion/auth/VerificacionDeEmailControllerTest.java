package ar.dentaflow.presentacion.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ar.dentaflow.aplicacion.usuarios.ServicioDeUsuarios;
import ar.dentaflow.dominio.notificaciones.EnviadorDeEmail;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import ar.dentaflow.dominio.notificaciones.MotivoFallo;
import ar.dentaflow.dominio.usuarios.HuellaDeToken;
import ar.dentaflow.dominio.usuarios.Rol;
import ar.dentaflow.infraestructura.email.EnviadorDeEmailSimulado;
import ar.dentaflow.infraestructura.seguridad.EmisorDeTokensJwt;
import com.jayway.jsonpath.JsonPath;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/**
 * C-32, spec verificacion-email-personal sobre HTTP con H2 y el canal simulado de email: alta pendiente, correo con el
 * enlace, verificación pública, reenvío por el administrador, límite por origen y logs sin datos. Sin
 * {@code @Transactional}: el correo sale después del commit; cada test borra lo suyo y usa su propia IP.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@ExtendWith(OutputCaptureExtension.class)
class VerificacionDeEmailControllerTest {

    private static final String ENLACE_INVALIDO =
            "El enlace de verificación no es válido o venció. Pedile al administrador que te lo reenvíe.";
    private static final Pattern ENLACE = Pattern.compile("/verificar-email\\?token=([A-Za-z0-9_-]{43})");
    private static final AtomicInteger IPS = new AtomicInteger(1);

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ServicioDeUsuarios usuarios;

    @Autowired
    private EmisorDeTokensJwt emisor;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private EnviadorDeEmail enviador;

    private final String sufijo = UUID.randomUUID().toString().substring(0, 8);
    private final String email = "verifica-" + sufijo + "@example.com";
    private final String ip = "203.0.113." + IPS.getAndIncrement();
    private String admin;

    @BeforeEach
    void preparar() {
        simulado().limpiar();
        admin = token(usuarios.crear("verifica-admin-" + sufijo + "@example.com", "contrasena-valida",
                Rol.ADMINISTRADOR, null).usuario().getId());
        simulado().limpiar();
    }

    @AfterEach
    void limpiar() {
        jdbc.update("DELETE FROM usuario WHERE email LIKE 'verifica-%'");
        simulado().limpiar();
    }

    private EnviadorDeEmailSimulado simulado() {
        return (EnviadorDeEmailSimulado) enviador;
    }

    private String token(Long id) {
        return "Bearer " + emisor.emitir(id).token();
    }

    private long altaPorApi() throws Exception {
        String cuerpo = mockMvc.perform(post("/api/usuarios").header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"contrasena\":\"contrasena-valida\",\"rol\":\"recepcion\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.emailVerificado").value(false))
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(cuerpo, "$.id")).longValue();
    }

    private ResultActions verificar(String token) throws Exception {
        return mockMvc.perform(post("/api/auth/verificar-email").with(pedido -> {
            pedido.setRemoteAddr(ip);
            return pedido;
        }).contentType(MediaType.APPLICATION_JSON).content("{\"token\":\"" + token + "\"}"));
    }

    private ResultActions reenviar(long id, String autorizacion) throws Exception {
        return mockMvc.perform(post("/api/usuarios/" + id + "/reenviar-verificacion").header("Authorization", autorizacion));
    }

    private String ultimoToken() {
        List<MensajeEmail> mensajes = simulado().mensajesPara(email);
        assertThat(mensajes).isNotEmpty();
        Matcher enlace = ENLACE.matcher(mensajes.get(mensajes.size() - 1).textoPlano());
        assertThat(enlace.find()).isTrue();
        return enlace.group(1);
    }

    private boolean verificadoEnLaBase() {
        return Boolean.TRUE.equals(jdbc.queryForObject("SELECT email_verificado FROM usuario WHERE email = ?",
                Boolean.class, email));
    }

    @Test
    void elAltaQuedaPendienteYEnviaElCorreoGuardandoSoloElHash() throws Exception {
        altaPorApi();

        List<MensajeEmail> mensajes = simulado().mensajesPara(email);
        assertThat(mensajes).hasSize(1);
        MensajeEmail correo = mensajes.get(0);
        assertThat(correo.asunto()).containsIgnoringCase("verific");
        assertThat(correo.textoPlano()).contains("/verificar-email?token=").contains("24 horas");
        assertThat(correo.html()).contains("/verificar-email?token=");
        String token = ultimoToken();
        String guardado = jdbc.queryForObject("SELECT token_verificacion_email FROM usuario WHERE email = ?",
                String.class, email);
        assertThat(guardado).isEqualTo(HuellaDeToken.de(token)).isNotEqualTo(token);
        assertThat(verificadoEnLaBase()).isFalse();
    }

    @Test
    void conElTokenVigenteVerificaYReutilizadoResponde400() throws Exception {
        altaPorApi();
        String token = ultimoToken();

        verificar(token).andExpect(status().isOk()).andExpect(jsonPath("$.mensaje").isNotEmpty());
        assertThat(verificadoEnLaBase()).isTrue();
        assertThat(jdbc.queryForObject("SELECT token_verificacion_email FROM usuario WHERE email = ?",
                String.class, email)).isNull();

        verificar(token).andExpect(status().isBadRequest()).andExpect(jsonPath("$.detail").value(ENLACE_INVALIDO));
        mockMvc.perform(get("/api/usuarios").header("Authorization", admin))
                .andExpect(jsonPath("$[?(@.email == '" + email + "')].emailVerificado").value(true))
                .andExpect(jsonPath("$[0].tokenVerificacionHash").doesNotExist());
    }

    @Test
    void conElTokenVencidoOInexistenteResponde400ConElMismoMensaje() throws Exception {
        altaPorApi();
        String token = ultimoToken();
        jdbc.update("UPDATE usuario SET token_verificacion_expira_en = DATEADD('MINUTE', -1, CURRENT_TIMESTAMP) "
                + "WHERE email = ?", email);

        verificar(token).andExpect(status().isBadRequest()).andExpect(jsonPath("$.detail").value(ENLACE_INVALIDO));
        verificar("x".repeat(43)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(ENLACE_INVALIDO));
        assertThat(verificadoEnLaBase()).isFalse();
    }

    @Test
    void conElTokenVacioResponde400() throws Exception {
        verificar("").andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/auth/verificar-email").with(pedido -> {
            pedido.setRemoteAddr(ip);
            return pedido;
        }).contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().isBadRequest());
    }

    @Test
    void siFallaElSmtpElAltaIgualSeCompletaYElReenvioLoCubre() throws Exception {
        simulado().fallarLasProximas(1, MotivoFallo.CONEXION);

        long id = altaPorApi();

        assertThat(simulado().mensajesPara(email)).isEmpty();
        assertThat(verificadoEnLaBase()).isFalse();
        reenviar(id, admin).andExpect(status().isAccepted());
        verificar(ultimoToken()).andExpect(status().isOk());
    }

    @Test
    void elReenvioInvalidaElEnlaceAnteriorYSoloValeElNuevo() throws Exception {
        long id = altaPorApi();
        String anterior = ultimoToken();

        reenviar(id, admin).andExpect(status().isAccepted());

        assertThat(simulado().mensajesPara(email)).hasSize(2);
        String nuevo = ultimoToken();
        assertThat(nuevo).isNotEqualTo(anterior);
        verificar(anterior).andExpect(status().isBadRequest());
        verificar(nuevo).andExpect(status().isOk());
    }

    @Test
    void reenviarAUnVerificadoDa409YAUnInexistente404() throws Exception {
        long id = altaPorApi();
        verificar(ultimoToken()).andExpect(status().isOk());
        simulado().limpiar();

        reenviar(id, admin).andExpect(status().isConflict());
        assertThat(simulado().mensajesPara(email)).isEmpty();
        reenviar(Long.MAX_VALUE, admin).andExpect(status().isNotFound());
    }

    @Test
    void recepcionYProfesionalNoReenvian() throws Exception {
        long id = altaPorApi();
        String recepcion = token(usuarios.crear("verifica-recepcion-" + sufijo + "@example.com", "contrasena-valida",
                Rol.RECEPCION, null).usuario().getId());

        reenviar(id, recepcion).andExpect(status().isForbidden());
        reenviar(id, "").andExpect(status().isUnauthorized());
    }

    @Test
    void elEndpointPublicoTieneLimitePorOrigen() throws Exception {
        for (int i = 0; i < 5; i++) {
            verificar("y".repeat(43)).andExpect(status().isBadRequest());
        }
        verificar("y".repeat(43)).andExpect(status().isTooManyRequests());
    }

    @Test
    void losLogsNoLlevanNiElEmailNiElToken(CapturedOutput salida) throws Exception {
        long id = altaPorApi();
        String token = ultimoToken();
        reenviar(id, admin).andExpect(status().isAccepted());
        String nuevo = ultimoToken();
        verificar(nuevo).andExpect(status().isOk());

        assertThat(salida.getAll()).contains("usuario=" + id)
                .doesNotContain(email).doesNotContain(token).doesNotContain(nuevo)
                .doesNotContain(HuellaDeToken.de(nuevo));
    }
}
