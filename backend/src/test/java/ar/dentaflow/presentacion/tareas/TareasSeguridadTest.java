package ar.dentaflow.presentacion.tareas;

import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.containsString;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ar.dentaflow.aplicacion.notificaciones.EnviarRecordatorios;
import ar.dentaflow.aplicacion.notificaciones.EnviarReintentosDeConfirmacion;
import ar.dentaflow.aplicacion.usuarios.ServicioDeUsuarios;
import ar.dentaflow.dominio.notificaciones.ResumenDeEjecucion;
import ar.dentaflow.dominio.usuarios.Rol;
import ar.dentaflow.infraestructura.seguridad.EmisorDeTokensJwt;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

/**
 * Spec recordatorios-turnos — "Disparo externo protegido por credencial de tarea" y autorizacion-por-rol — "Tarea
 * sin credencial de tarea" (design D7), con la operación de envío simulada.
 */
@SpringBootTest(properties = "app.tareas.token=" + TareasSeguridadTest.TOKEN)
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class TareasSeguridadTest {

    static final String TOKEN = "token-de-tarea-solo-para-pruebas-0123456789";
    private static final String RECORDATORIOS = "/api/tareas/recordatorios";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ServicioDeUsuarios usuarios;

    @Autowired
    private EmisorDeTokensJwt emisor;

    @MockitoBean
    private EnviarRecordatorios enviarRecordatorios;

    @MockitoBean
    private EnviarReintentosDeConfirmacion enviarReintentos;

    private String admin;

    @BeforeEach
    void preparar() {
        Long id = usuarios.crear("tareas-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com",
                "contrasena-valida", Rol.ADMINISTRADOR, null).usuario().getId();
        admin = "Bearer " + emisor.emitir(id).token();
        when(enviarRecordatorios.ejecutar()).thenReturn(new ResumenDeEjecucion(3, 1, 1, 1));
        when(enviarReintentos.ejecutar()).thenReturn(new ResumenDeEjecucion(2, 2, 0, 0));
    }

    @Test
    void conLaCredencialCorrectaEjecutaUnaVezYDevuelveElResumen() throws Exception {
        mockMvc.perform(post(RECORDATORIOS).header("X-Tarea-Token", TOKEN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.seleccionados").value(3))
                .andExpect(jsonPath("$.enviados").value(1))
                .andExpect(jsonPath("$.fallidos").value(1))
                .andExpect(jsonPath("$.omitidos").value(1))
                .andExpect(jsonPath("$.reintentos.seleccionados").value(2))
                .andExpect(jsonPath("$.reintentos.enviados").value(2))
                .andExpect(jsonPath("$.reintentos.fallidos").value(0))
                .andExpect(jsonPath("$.reintentos.omitidos").value(0));

        verify(enviarRecordatorios, times(1)).ejecutar();
        var orden = inOrder(enviarRecordatorios, enviarReintentos);
        orden.verify(enviarRecordatorios).ejecutar();
        orden.verify(enviarReintentos).ejecutar();
    }

    /** C-22 design D6: un error en los segundos avisos no deshace ni oculta los recordatorios ya enviados. */
    @Test
    void siFallanLosSegundosAvisosResponde200ConLosRecordatoriosYReintentosVacio() throws Exception {
        when(enviarReintentos.ejecutar()).thenThrow(new IllegalStateException("falla de prueba"));

        mockMvc.perform(post(RECORDATORIOS).header("X-Tarea-Token", TOKEN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enviados").value(1))
                .andExpect(jsonPath("$.reintentos.seleccionados").value(0))
                .andExpect(jsonPath("$.reintentos.enviados").value(0));
    }

    @Test
    void sinCredencialConOtraOSoloConElJwtDeUnAdministradorDa401YNoEjecuta() throws Exception {
        mockMvc.perform(post(RECORDATORIOS))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(header().string("WWW-Authenticate", "Tarea"));
        mockMvc.perform(post(RECORDATORIOS).header("X-Tarea-Token", TOKEN + "x"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post(RECORDATORIOS).header("Authorization", admin))
                .andExpect(status().isUnauthorized())
                .andExpect(content().string(not(containsString(TOKEN))));
        mockMvc.perform(post(RECORDATORIOS).header("Authorization", "Bearer " + TOKEN))
                .andExpect(status().isUnauthorized());

        verify(enviarRecordatorios, never()).ejecutar();
        verify(enviarReintentos, never()).ejecutar();
    }

    @Test
    void laCredencialDeTareaNoAbreElRestoDeLaApi() throws Exception {
        mockMvc.perform(get("/api/parametros").header("X-Tarea-Token", TOKEN))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("WWW-Authenticate", "Bearer"));
        mockMvc.perform(get("/api/parametros").header("Authorization", admin))
                .andExpect(status().isOk());
    }

    @Test
    void otraRutaBajoTareasTambienExigeLaCredencial() throws Exception {
        mockMvc.perform(post("/api/tareas/otra").header("Authorization", admin))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("WWW-Authenticate", "Tarea"));
    }
}
