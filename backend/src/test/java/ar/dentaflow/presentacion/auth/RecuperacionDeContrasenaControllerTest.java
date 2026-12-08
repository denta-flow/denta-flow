package ar.dentaflow.presentacion.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ar.dentaflow.aplicacion.usuarios.ServicioDeUsuarios;
import ar.dentaflow.dominio.notificaciones.EnviadorDeEmail;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import ar.dentaflow.dominio.usuarios.Rol;
import ar.dentaflow.dominio.usuarios.TokenDeRecuperacion;
import ar.dentaflow.infraestructura.email.EnviadorDeEmailSimulado;
import ar.dentaflow.infraestructura.seguridad.EmisorDeTokensJwt;
import ar.dentaflow.infraestructura.seguridad.PropiedadesAuth;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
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
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/**
 * C-29, spec recuperacion-contrasena y autenticacion-personal "Tokens anteriores a un cambio de credencial" sobre
 * HTTP con H2 y el canal simulado de email. Sin {@code @Transactional}: el email sale después del commit; cada test
 * borra lo suyo. Cada test usa su propia IP para no compartir el límite por origen.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@ExtendWith(OutputCaptureExtension.class)
class RecuperacionDeContrasenaControllerTest {

    private static final String MENSAJE_GENERICO =
            "Si el email corresponde a una cuenta activa, te enviamos un enlace para restablecer la contraseña.";
    private static final Pattern ENLACE = Pattern.compile("/restablecer-contrasena\\?token=([A-Za-z0-9_-]{43})");
    private static final AtomicInteger IPS = new AtomicInteger(1);

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ServicioDeUsuarios usuarios;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private EnviadorDeEmail enviador;

    @Autowired
    private JwtEncoder codificadorJwt;

    @Autowired
    private PropiedadesAuth propiedades;

    private final String email = "recupera-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
    private final String ip = "198.51.100." + IPS.getAndIncrement();

    @BeforeEach
    void limpiarCorreo() {
        simulado().limpiar();
    }

    @AfterEach
    void limpiar() {
        jdbc.update("DELETE FROM tokens_recuperacion_contrasena WHERE usuario_id IN "
                + "(SELECT id FROM usuario WHERE email LIKE 'recupera-%')");
        jdbc.update("DELETE FROM usuario WHERE email LIKE 'recupera-%'");
        simulado().limpiar();
    }

    private EnviadorDeEmailSimulado simulado() {
        return (EnviadorDeEmailSimulado) enviador;
    }

    /** Usuario verificado (C-32), para que pueda ingresar; sin correos previos a la recuperación. */
    private long crearUsuario(String contrasena) {
        return usuarios.crearVerificado(email, contrasena, Rol.RECEPCION, null).usuario().getId();
    }

    /** Usuario pendiente de verificar su email (C-32); devuelve el token del correo de verificación. */
    private String crearPendiente(String contrasena) {
        usuarios.crear(email, contrasena, Rol.RECEPCION, null);
        Matcher enlace = Pattern.compile("/verificar-email\\?token=([A-Za-z0-9_-]{43})")
                .matcher(simulado().mensajesPara(email).get(0).textoPlano());
        assertThat(enlace.find()).isTrue();
        simulado().limpiar();
        return enlace.group(1);
    }

    private boolean verificado() {
        return Boolean.TRUE.equals(jdbc.queryForObject("SELECT email_verificado FROM usuario WHERE email = ?",
                Boolean.class, email));
    }

    @Test
    void elRestablecimientoDeUnPendienteVerificaElEmailEInvalidaSuEnlace() throws Exception {
        String verificacion = crearPendiente("contrasena-vieja");
        login("contrasena-vieja").andExpect(status().isForbidden());
        pedir(email).andExpect(status().isOk());

        restablecer(tokenDelEmail(), "contrasena-nueva-12").andExpect(status().isOk());

        assertThat(verificado()).isTrue();
        mockMvc.perform(post("/api/auth/verificar-email").with(pedido -> {
            pedido.setRemoteAddr(ip);
            return pedido;
        }).contentType(MediaType.APPLICATION_JSON).content("{\"token\":\"" + verificacion + "\"}"))
                .andExpect(status().isBadRequest());
        login("contrasena-nueva-12").andExpect(status().isOk());
    }

    @Test
    void unRestablecimientoRechazadoNoCambiaLaVerificacion() throws Exception {
        crearPendiente("contrasena-vieja");

        restablecer("no-existe-" + UUID.randomUUID(), "contrasena-nueva-12").andExpect(status().isBadRequest());

        assertThat(verificado()).isFalse();
    }

    private ResultActions pedir(String emailPedido) throws Exception {
        return mockMvc.perform(post("/api/auth/recuperar-contrasena").with(pedido -> {
            pedido.setRemoteAddr(ip);
            return pedido;
        }).contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"" + emailPedido + "\"}"));
    }

    private ResultActions restablecer(String token, String contrasena) throws Exception {
        return mockMvc.perform(post("/api/auth/restablecer-contrasena").with(pedido -> {
            pedido.setRemoteAddr(ip);
            return pedido;
        }).contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"" + token + "\",\"contrasena\":\"" + contrasena + "\"}"));
    }

    private ResultActions login(String contrasena) throws Exception {
        return mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"contrasena\":\"" + contrasena + "\"}"));
    }

    private String tokenDelEmail() {
        List<MensajeEmail> mensajes = simulado().mensajesPara(email);
        assertThat(mensajes).hasSize(1);
        Matcher enlace = ENLACE.matcher(mensajes.get(0).textoPlano());
        assertThat(enlace.find()).isTrue();
        return enlace.group(1);
    }

    @Test
    void conUnUsuarioActivoRespondeGenericoYEnviaElEnlaceGuardandoSoloElHash() throws Exception {
        long id = crearUsuario("contrasena-vieja");

        pedir("  " + email.toUpperCase() + " ").andExpect(status().isOk())
                .andExpect(jsonPath("$.mensaje").value(MENSAJE_GENERICO))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("no-store")));

        String token = tokenDelEmail();
        MensajeEmail mensaje = simulado().mensajesPara(email).get(0);
        assertThat(mensaje.textoPlano()).contains("http://localhost:5173/restablecer-contrasena?token=" + token)
                .contains("60 minutos");
        List<String> hashes = jdbc.queryForList(
                "SELECT token_hash FROM tokens_recuperacion_contrasena WHERE usuario_id = ?", String.class, id);
        assertThat(hashes).containsExactly(TokenDeRecuperacion.hashDe(token)).doesNotContain(token);
        Timestamp expira = jdbc.queryForObject(
                "SELECT expira_en FROM tokens_recuperacion_contrasena WHERE usuario_id = ?", Timestamp.class, id);
        assertThat(Duration.between(Instant.now(), expira.toInstant()).toMinutes()).isBetween(58L, 60L);
    }

    @Test
    void conEmailInexistenteODesactivadoRespondeLoMismoSinEnviarNada() throws Exception {
        pedir(email).andExpect(status().isOk()).andExpect(jsonPath("$.mensaje").value(MENSAJE_GENERICO));

        long id = crearUsuario("contrasena-vieja");
        jdbc.update("UPDATE usuario SET activo = FALSE WHERE id = ?", id);
        pedir(email).andExpect(status().isOk()).andExpect(jsonPath("$.mensaje").value(MENSAJE_GENERICO));

        assertThat(simulado().mensajesPara(email)).isEmpty();
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM tokens_recuperacion_contrasena WHERE usuario_id = ?",
                Long.class, id)).isZero();
    }

    @Test
    void unEmailMalFormadoDa400SinRepetirlo() throws Exception {
        pedir("sin-arroba").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.email").isNotEmpty())
                .andExpect(content().string(not(containsString("sin-arroba"))));
    }

    @Test
    void restablecerCambiaLaContrasenaYElTokenNoSirveDosVeces() throws Exception {
        long id = crearUsuario("contrasena-vieja");
        pedir(email).andExpect(status().isOk());
        String token = tokenDelEmail();

        restablecer(token, "contrasena-nueva-12").andExpect(status().isOk())
                .andExpect(jsonPath("$.mensaje").isNotEmpty());

        login("contrasena-nueva-12").andExpect(status().isOk());
        login("contrasena-vieja").andExpect(status().isUnauthorized());
        assertThat(jdbc.queryForObject("SELECT usado_en FROM tokens_recuperacion_contrasena WHERE usuario_id = ?",
                Timestamp.class, id)).isNotNull();
        restablecer(token, "otra-contrasena-12").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("El enlace no es válido o venció. Pedí uno nuevo."));
        login("contrasena-nueva-12").andExpect(status().isOk());
    }

    @Test
    void unTokenVencidoInexistenteOReemplazadoDa400() throws Exception {
        long id = crearUsuario("contrasena-vieja");
        String vencido = "vencido-" + UUID.randomUUID();
        jdbc.update("INSERT INTO tokens_recuperacion_contrasena (usuario_id, token_hash, expira_en, creado_en) "
                + "VALUES (?, ?, ?, ?)", id, TokenDeRecuperacion.hashDe(vencido),
                Timestamp.from(Instant.now().minusSeconds(60)), Timestamp.from(Instant.now().minusSeconds(3660)));

        restablecer(vencido, "contrasena-nueva-12").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("El enlace no es válido o venció. Pedí uno nuevo."));
        restablecer("no-existe-" + UUID.randomUUID(), "contrasena-nueva-12").andExpect(status().isBadRequest());

        pedir(email).andExpect(status().isOk());
        String primero = tokenDelEmail();
        simulado().limpiar();
        pedir(email).andExpect(status().isOk());
        tokenDelEmail();
        restablecer(primero, "contrasena-nueva-12").andExpect(status().isBadRequest());
        login("contrasena-vieja").andExpect(status().isOk());
    }

    @Test
    void unaContrasenaFueraDeLaPoliticaDa400YElTokenSigueSinUsar() throws Exception {
        long id = crearUsuario("contrasena-vieja");
        pedir(email).andExpect(status().isOk());
        String token = tokenDelEmail();

        restablecer(token, "corta").andExpect(status().isBadRequest());

        assertThat(jdbc.queryForObject("SELECT usado_en FROM tokens_recuperacion_contrasena WHERE usuario_id = ?",
                Timestamp.class, id)).isNull();
        restablecer(token, "contrasena-nueva-12").andExpect(status().isOk());
    }

    @Test
    void elSextoPedidoDesdeElMismoOrigenDa429SinEnviarEmails() throws Exception {
        crearUsuario("contrasena-vieja");
        for (int i = 0; i < 5; i++) {
            pedir("otro-" + i + "@example.com").andExpect(status().isOk());
        }

        pedir(email).andExpect(status().isTooManyRequests()).andExpect(header().exists(HttpHeaders.RETRY_AFTER));

        assertThat(simulado().mensajesPara(email)).isEmpty();
    }

    @Test
    void losLogsNoTienenEmailTokenNiContrasena(CapturedOutput salida) throws Exception {
        crearUsuario("contrasena-vieja");
        pedir(email).andExpect(status().isOk());
        String token = tokenDelEmail();
        restablecer(token, "contrasena-nueva-12").andExpect(status().isOk());

        assertThat(salida.getAll()).doesNotContain(email, token, "contrasena-nueva-12", ip);
    }

    @Test
    void unTokenDeAccesoEmitidoAntesDelRestablecimientoDejaDeValer() throws Exception {
        long id = crearUsuario("contrasena-vieja");
        String anterior = tokenEmitidoHace(id, Duration.ofHours(1));
        mockMvc.perform(get("/api/auth/yo").header(HttpHeaders.AUTHORIZATION, anterior)).andExpect(status().isOk());

        pedir(email).andExpect(status().isOk());
        restablecer(tokenDelEmail(), "contrasena-nueva-12").andExpect(status().isOk());

        mockMvc.perform(get("/api/auth/yo").header(HttpHeaders.AUTHORIZATION, anterior))
                .andExpect(status().isUnauthorized());
        String nuevo = "Bearer " + com.jayway.jsonpath.JsonPath.read(login("contrasena-nueva-12")
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString(), "$.token");
        mockMvc.perform(get("/api/auth/yo").header(HttpHeaders.AUTHORIZATION, nuevo)).andExpect(status().isOk());
    }

    @Test
    void elBlanqueoDelAdministradorTambienCierraLasSesionesPrevias() throws Exception {
        long id = crearUsuario("contrasena-vieja");
        String anterior = tokenEmitidoHace(id, Duration.ofHours(1));
        long admin = usuarios.crear("recupera-admin-" + UUID.randomUUID().toString().substring(0, 6) + "@example.com",
                "contrasena-admin", Rol.ADMINISTRADOR, null).usuario().getId();

        mockMvc.perform(put("/api/usuarios/" + id + "/contrasena")
                .header(HttpHeaders.AUTHORIZATION, tokenEmitidoHace(admin, Duration.ZERO))
                .contentType(MediaType.APPLICATION_JSON).content("{\"contrasena\":\"contrasena-blanqueada\"}"))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/auth/yo").header(HttpHeaders.AUTHORIZATION, anterior))
                .andExpect(status().isUnauthorized());
    }

    /** Token firmado con la clave real pero con un reloj corrido hacia atrás. */
    private String tokenEmitidoHace(long usuarioId, Duration hace) {
        Clock reloj = Clock.fixed(Instant.now().minus(hace), ZoneOffset.UTC);
        return "Bearer " + new EmisorDeTokensJwt(codificadorJwt, propiedades, reloj).emitir(usuarioId).token();
    }
}
