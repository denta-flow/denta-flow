package ar.dentaflow.presentacion.publico;

import static org.hamcrest.Matchers.aMapWithSize;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ar.dentaflow.aplicacion.usuarios.ServicioDeUsuarios;
import ar.dentaflow.dominio.usuarios.Rol;
import ar.dentaflow.infraestructura.seguridad.EmisorDeTokensJwt;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

/** Spec asistente-virtual — "Reglas públicas de la reserva" (C-26, design D3). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ReglasReservaPublicoControllerTest {

    private static final String REGLAS = "/api/publico/reglas-reserva";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ServicioDeUsuarios usuarios;

    @Autowired
    private EmisorDeTokensJwt emisor;

    @Test
    void consultaSinTokenDevuelveSoloLasDosReglasSinCache() throws Exception {
        mockMvc.perform(get(REGLAS))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("no-store")))
                .andExpect(jsonPath("$", aMapWithSize(2)))
                .andExpect(jsonPath("$.anticipacionMinimaHoras").value(24))
                .andExpect(jsonPath("$.diasMaximosConsulta").value(14));
    }

    @Test
    void reflejaLaAnticipacionQueGuardaElAdministrador() throws Exception {
        String email = "admin-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
        Long adminId = usuarios.crear(email, "contrasena-valida", Rol.ADMINISTRADOR, null).usuario().getId();

        mockMvc.perform(put("/api/parametros/anticipacion-minima-horas")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + emisor.emitir(adminId).token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"valor\":\"48\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(get(REGLAS))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.anticipacionMinimaHoras").value(48));
    }
}
