package ar.dentaflow.presentacion.usuarios;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ar.dentaflow.aplicacion.usuarios.ServicioDeUsuarios;
import ar.dentaflow.dominio.notificaciones.EnviadorDeEmail;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import ar.dentaflow.dominio.usuarios.Rol;
import ar.dentaflow.infraestructura.email.EnviadorDeEmailSimulado;
import ar.dentaflow.infraestructura.seguridad.EmisorDeTokensJwt;
import ar.dentaflow.infraestructura.seguridad.PropiedadesAuth;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/**
 * C-32, spec gestion-usuarios "Cambio de email por el administrador" sobre HTTP con H2 y el canal simulado: el email
 * nuevo queda pendiente, recibe el correo y las sesiones abiertas del usuario dejan de valer. Sin
 * {@code @Transactional}: el correo sale después del commit; cada test borra lo suyo.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CambioDeEmailControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ServicioDeUsuarios usuarios;

    @Autowired
    private EmisorDeTokensJwt emisor;

    @Autowired
    private JwtEncoder codificadorJwt;

    @Autowired
    private PropiedadesAuth propiedades;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private EnviadorDeEmail enviador;

    private final String sufijo = UUID.randomUUID().toString().substring(0, 8);
    private final String email = "cambia-" + sufijo + "@example.com";
    private final String nuevo = "cambia-nuevo-" + sufijo + "@example.com";
    private long adminId;
    private String admin;
    private long id;

    @BeforeEach
    void preparar() {
        adminId = usuarios.crearVerificado("cambia-admin-" + sufijo + "@example.com", "contrasena-valida",
                Rol.ADMINISTRADOR, null).usuario().getId();
        admin = "Bearer " + emisor.emitir(adminId).token();
        id = usuarios.crearVerificado(email, "contrasena-valida", Rol.RECEPCION, null).usuario().getId();
        simulado().limpiar();
    }

    @AfterEach
    void limpiar() {
        jdbc.update("DELETE FROM usuario WHERE email LIKE 'cambia-%'");
        simulado().limpiar();
    }

    private EnviadorDeEmailSimulado simulado() {
        return (EnviadorDeEmailSimulado) enviador;
    }

    private ResultActions cambiar(long usuarioId, String emailNuevo, String autorizacion) throws Exception {
        return mockMvc.perform(put("/api/usuarios/" + usuarioId + "/email").header("Authorization", autorizacion)
                .contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"" + emailNuevo + "\"}"));
    }

    /** Token firmado con la clave real pero emitido unos segundos antes, como una sesión ya abierta. */
    private String sesionAbierta(long usuarioId) {
        Clock reloj = Clock.fixed(Instant.now().minusSeconds(30), ZoneOffset.UTC);
        return "Bearer " + new EmisorDeTokensJwt(codificadorJwt, propiedades, reloj).emitir(usuarioId).token();
    }

    @Test
    void cambiaElEmailLoDejaPendienteEnviaElCorreoAlNuevoYCierraLasSesiones() throws Exception {
        String sesion = sesionAbierta(id);
        mockMvc.perform(get("/api/auth/yo").header("Authorization", sesion)).andExpect(status().isOk());

        cambiar(id, nuevo.toUpperCase(), admin).andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(nuevo))
                .andExpect(jsonPath("$.emailVerificado").value(false));

        List<MensajeEmail> correos = simulado().mensajesPara(nuevo);
        assertThat(correos).hasSize(1);
        assertThat(correos.get(0).textoPlano()).contains("/verificar-email?token=");
        assertThat(simulado().mensajesPara(email)).isEmpty();
        mockMvc.perform(get("/api/auth/yo").header("Authorization", sesion)).andExpect(status().isUnauthorized());
    }

    @Test
    void conElMismoEmailNoEnviaNadaNiCambiaElEstado() throws Exception {
        cambiar(id, email.toUpperCase(), admin).andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.emailVerificado").value(true));

        assertThat(simulado().mensajes()).isEmpty();
    }

    @Test
    void unEmailEnUsoOElPropioUsuarioDan409() throws Exception {
        usuarios.crearVerificado(nuevo, "contrasena-valida", Rol.RECEPCION, null);

        cambiar(id, nuevo, admin).andExpect(status().isConflict());
        cambiar(adminId, "cambia-otro-" + sufijo + "@example.com", admin).andExpect(status().isConflict());
        assertThat(simulado().mensajes()).isEmpty();
    }

    @Test
    void unEmailMalFormadoDa400() throws Exception {
        cambiar(id, "sin-arroba", admin).andExpect(status().isBadRequest());
        cambiar(id, "", admin).andExpect(status().isBadRequest());
    }

    @Test
    void losOtrosRolesReciben403() throws Exception {
        String recepcion = "Bearer " + emisor.emitir(usuarios.crearVerificado("cambia-recepcion-" + sufijo
                + "@example.com", "contrasena-valida", Rol.RECEPCION, null).usuario().getId()).token();

        cambiar(id, nuevo, recepcion).andExpect(status().isForbidden());
        cambiar(id, nuevo, "").andExpect(status().isUnauthorized());
    }
}
