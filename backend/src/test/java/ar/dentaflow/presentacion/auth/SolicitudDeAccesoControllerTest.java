package ar.dentaflow.presentacion.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ar.dentaflow.aplicacion.usuarios.ServicioDeUsuarios;
import ar.dentaflow.dominio.usuarios.Rol;
import ar.dentaflow.escenarios.EscenarioDeAgendaJdbc;
import ar.dentaflow.infraestructura.seguridad.EmisorDeTokensJwt;
import jakarta.persistence.EntityManager;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

/**
 * C-29, spec solicitud-acceso-personal sobre HTTP con H2: solicitud pública con respuesta genérica, límite por origen,
 * y aprobación o rechazo solo por el administrador con las reglas del alta de usuarios (C-04).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class SolicitudDeAccesoControllerTest {

    private static final String MENSAJE_GENERICO =
            "Recibimos tu solicitud. Queda pendiente de aprobación por el administrador del consultorio.";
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
    private EntityManager em;

    private final String email = "solicita-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
    private final String ip = "203.0.113." + IPS.getAndIncrement();
    private String admin;

    @BeforeEach
    void crearAdministrador() {
        admin = bearer(Rol.ADMINISTRADOR, null);
    }

    private String bearer(Rol rol, Long profesionalId) {
        String otro = "personal-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
        return "Bearer " + emisor.emitir(usuarios.crear(otro, "contrasena-valida", rol, profesionalId).usuario()
                .getId()).token();
    }

    private ResultActions solicitar(String cuerpo) throws Exception {
        return mockMvc.perform(post("/api/auth/solicitar-acceso").with(pedido -> {
            pedido.setRemoteAddr(ip);
            return pedido;
        }).contentType(MediaType.APPLICATION_JSON).content(cuerpo));
    }

    private String cuerpo(String nombre, String emailPedido, String contrasena, String rol) {
        return "{\"nombre\":\"" + nombre + "\",\"email\":\"" + emailPedido + "\",\"contrasena\":\"" + contrasena
                + "\",\"rol\":\"" + rol + "\"}";
    }

    private long idDeLaSolicitud() {
        return jdbc.queryForObject("SELECT id FROM solicitudes_de_acceso WHERE email = ?", Long.class, email);
    }

    /** C-32: la verificación por HTTP se prueba en VerificacionDeEmailControllerTest; acá alcanza con el estado. */
    private void verificar() {
        em.flush();
        em.clear();
        jdbc.update("UPDATE usuario SET email_verificado = TRUE, token_verificacion_email = NULL WHERE email = ?", email);
    }

    private ResultActions login(String contrasena) throws Exception {
        return mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"contrasena\":\"" + contrasena + "\"}"));
    }

    @Test
    void unaSolicitudValidaQuedaPendienteConElHashYSinUsuario() throws Exception {
        solicitar(cuerpo("Ana Pereyra", email, "contrasena-de-ana", "recepcion"))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.mensaje").value(MENSAJE_GENERICO));

        assertThat(jdbc.queryForObject("SELECT estado FROM solicitudes_de_acceso WHERE email = ?", String.class, email))
                .isEqualTo("pendiente");
        assertThat(jdbc.queryForObject("SELECT credencial_hash FROM solicitudes_de_acceso WHERE email = ?",
                String.class, email)).startsWith("$2").doesNotContain("contrasena-de-ana");
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM usuario WHERE email = ?", Long.class, email)).isZero();
        login("contrasena-de-ana").andExpect(status().isUnauthorized());
    }

    @Test
    void conUnEmailYaUsadoRespondeLoMismoSinGuardarOtra() throws Exception {
        usuarios.crear(email, "contrasena-valida", Rol.RECEPCION, null);
        solicitar(cuerpo("Ana", email, "contrasena-de-ana", "recepcion")).andExpect(status().isAccepted())
                .andExpect(jsonPath("$.mensaje").value(MENSAJE_GENERICO));

        String otro = "solicita-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
        solicitar(cuerpo("Bruno", otro, "contrasena-de-bruno", "profesional")).andExpect(status().isAccepted());
        solicitar(cuerpo("Bruno", otro.toUpperCase(), "contrasena-de-bruno", "profesional"))
                .andExpect(status().isAccepted()).andExpect(jsonPath("$.mensaje").value(MENSAJE_GENERICO));

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM solicitudes_de_acceso WHERE email IN (?, ?)", Long.class,
                email, otro)).isEqualTo(1L);
    }

    @Test
    void rolAdministradorODatosInvalidosDan400SinRepetirValores() throws Exception {
        solicitar(cuerpo("Ana", email, "contrasena-de-ana", "administrador")).andExpect(status().isBadRequest());
        solicitar(cuerpo("", email, "contrasena-de-ana", "recepcion")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.nombre").isNotEmpty());
        solicitar(cuerpo("Ana", email, "corta", "recepcion")).andExpect(status().isBadRequest())
                .andExpect(content().string(not(containsString("corta"))));

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM solicitudes_de_acceso WHERE email = ?", Long.class,
                email)).isZero();
    }

    @Test
    void laSextaSolicitudDelMismoOrigenDa429() throws Exception {
        for (int i = 0; i < 5; i++) {
            solicitar(cuerpo("Persona", "solicita-" + i + "-" + UUID.randomUUID().toString().substring(0, 4)
                    + "@example.com", "contrasena-valida", "recepcion")).andExpect(status().isAccepted());
        }
        solicitar(cuerpo("Ana", email, "contrasena-de-ana", "recepcion"))
                .andExpect(status().isTooManyRequests()).andExpect(header().exists(HttpHeaders.RETRY_AFTER));
    }

    @Test
    void elAdministradorListaYApruebaComoRecepcionYLaPersonaIngresaConSuContrasena() throws Exception {
        solicitar(cuerpo("Ana Pereyra", email, "contrasena-de-ana", "recepcion")).andExpect(status().isAccepted());
        long id = idDeLaSolicitud();

        mockMvc.perform(get("/api/usuarios/solicitudes").header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + id + ")].nombre").value("Ana Pereyra"))
                .andExpect(jsonPath("$[?(@.id == " + id + ")].email").value(email))
                .andExpect(jsonPath("$[?(@.id == " + id + ")].rolSolicitado").value("recepcion"))
                .andExpect(content().string(not(containsString("credencial"))));

        mockMvc.perform(post("/api/usuarios/solicitudes/" + id + "/aprobar").header(HttpHeaders.AUTHORIZATION, admin)
                .contentType(MediaType.APPLICATION_JSON).content("{\"rol\":\"recepcion\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.rol").value("recepcion"))
                .andExpect(jsonPath("$.activo").value(true))
                .andExpect(jsonPath("$.emailVerificado").value(false));

        // C-32: queda pendiente con un enlace emitido y no ingresa hasta verificar.
        assertThat(jdbc.queryForObject("SELECT token_verificacion_email FROM usuario WHERE email = ?", String.class,
                email)).hasSize(64);
        login("contrasena-de-ana").andExpect(status().isForbidden());
        verificar();
        login("contrasena-de-ana").andExpect(status().isOk());
        mockMvc.perform(get("/api/usuarios/solicitudes").header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(jsonPath("$[?(@.id == " + id + ")]", hasSize(0)));
        mockMvc.perform(post("/api/usuarios/solicitudes/" + id + "/rechazar").header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isConflict());
    }

    @Test
    void aprobarComoProfesionalExigeElProfesionalAVincular() throws Exception {
        long profesional = new EscenarioDeAgendaJdbc(jdbc).profesional();
        solicitar(cuerpo("Bruno Díaz", email, "contrasena-de-bruno", "profesional")).andExpect(status().isAccepted());
        long id = idDeLaSolicitud();

        mockMvc.perform(post("/api/usuarios/solicitudes/" + id + "/aprobar").header(HttpHeaders.AUTHORIZATION, admin)
                .contentType(MediaType.APPLICATION_JSON).content("{\"rol\":\"profesional\"}"))
                .andExpect(status().isBadRequest());
        assertThat(jdbc.queryForObject("SELECT estado FROM solicitudes_de_acceso WHERE id = ?", String.class, id))
                .isEqualTo("pendiente");

        mockMvc.perform(post("/api/usuarios/solicitudes/" + id + "/aprobar").header(HttpHeaders.AUTHORIZATION, admin)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"rol\":\"profesional\",\"profesionalId\":" + profesional + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rol").value("profesional"))
                .andExpect(jsonPath("$.profesionalId").value(profesional));
        verificar();
        login("contrasena-de-bruno").andExpect(status().isOk());
    }

    @Test
    void rechazarNoCreaUsuario() throws Exception {
        solicitar(cuerpo("Ana", email, "contrasena-de-ana", "recepcion")).andExpect(status().isAccepted());
        long id = idDeLaSolicitud();

        mockMvc.perform(post("/api/usuarios/solicitudes/" + id + "/rechazar").header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isNoContent());
        em.flush();

        assertThat(jdbc.queryForObject("SELECT estado FROM solicitudes_de_acceso WHERE id = ?", String.class, id))
                .isEqualTo("rechazada");
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM usuario WHERE email = ?", Long.class, email)).isZero();
        login("contrasena-de-ana").andExpect(status().isUnauthorized());
    }

    @Test
    void losOtrosRolesNoGestionanSolicitudes() throws Exception {
        solicitar(cuerpo("Ana", email, "contrasena-de-ana", "recepcion")).andExpect(status().isAccepted());
        long id = idDeLaSolicitud();
        String recepcion = bearer(Rol.RECEPCION, null);
        String profesional = bearer(Rol.PROFESIONAL, new EscenarioDeAgendaJdbc(jdbc).profesional());

        for (String quien : new String[] {recepcion, profesional}) {
            mockMvc.perform(get("/api/usuarios/solicitudes").header(HttpHeaders.AUTHORIZATION, quien))
                    .andExpect(status().isForbidden());
            mockMvc.perform(post("/api/usuarios/solicitudes/" + id + "/aprobar")
                    .header(HttpHeaders.AUTHORIZATION, quien).contentType(MediaType.APPLICATION_JSON)
                    .content("{\"rol\":\"recepcion\"}")).andExpect(status().isForbidden());
        }
        mockMvc.perform(get("/api/usuarios/solicitudes")).andExpect(status().isUnauthorized());
    }
}
