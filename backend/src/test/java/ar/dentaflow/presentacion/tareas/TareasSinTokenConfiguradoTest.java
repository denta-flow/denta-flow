package ar.dentaflow.presentacion.tareas;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Spec recordatorios-turnos — "Variable sin configurar": la API arranca, el endpoint rechaza todo y el arranque
 * avisa sin mostrar secretos. El token vacío explícito fuerza un contexto propio, así el aviso de arranque se
 * captura acá.
 */
@ExtendWith(OutputCaptureExtension.class)
@SpringBootTest(properties = "app.tareas.token=")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TareasSinTokenConfiguradoTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void elEndpointRechazaCualquierHeaderYElArranqueAvisaSinSecretos(CapturedOutput salida) throws Exception {
        for (String header : new String[] {"", "x", "cualquier-valor-de-mas-de-treinta-y-dos-caracteres"}) {
            mockMvc.perform(post("/api/tareas/recordatorios").header("X-Tarea-Token", header))
                    .andExpect(status().isUnauthorized());
        }
        mockMvc.perform(post("/api/tareas/recordatorios")).andExpect(status().isUnauthorized());

        String aviso = salida.getAll().lines()
                .filter(linea -> linea.contains("WARN") && linea.contains("APP_TAREAS_TOKEN"))
                .findFirst().orElse("");
        assertThat(aviso).contains("deshabilitado").contains("/api/tareas/**");
        assertThat(aviso).doesNotContain("clave-solo-para-pruebas").doesNotContain("secreto");
    }
}
