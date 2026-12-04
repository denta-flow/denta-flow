package ar.dentaflow.configuracion;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.Reader;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.yaml.snakeyaml.Yaml;

/** Spec configuracion-entorno (C-31), "Blueprint de la API sin secretos". */
class BlueprintDeRenderTest {

    private static Map<String, Object> servicio;
    private static Map<String, Map<String, Object>> variables;

    @BeforeAll
    @SuppressWarnings("unchecked")
    static void leer() throws Exception {
        try (Reader archivo = Files.newBufferedReader(Path.of("..", "render.yaml"))) {
            Map<String, Object> blueprint = new Yaml().load(archivo);
            servicio = ((List<Map<String, Object>>) blueprint.get("services")).getFirst();
        }
        variables = ((List<Map<String, Object>>) servicio.get("envVars")).stream()
                .collect(Collectors.toMap(variable -> (String) variable.get("key"), Function.identity()));
    }

    @Test
    void describeLaApiGratuitaConSuControlDeSalud() {
        assertThat(servicio).containsEntry("runtime", "docker").containsEntry("plan", "free")
                .containsEntry("rootDir", "backend").containsEntry("healthCheckPath", "/actuator/health");
    }

    @Test
    void losSecretosNoTienenValor() {
        assertThat(variables).containsKeys("SPRING_DATASOURCE_URL", "SPRING_DATASOURCE_USERNAME",
                "SPRING_DATASOURCE_PASSWORD", "AUTH_SECRET", "APP_ADMIN_EMAIL", "APP_ADMIN_PASSWORD",
                "SPRING_MAIL_USERNAME", "SPRING_MAIL_PASSWORD", "APP_MAIL_FROM", "APP_TAREAS_TOKEN", "APP_BASE_URL",
                "APP_CORS_ORIGINS", "APP_SEED_DEMO", "APP_MAIL_MODO", "SPRING_MAIL_HOST", "SPRING_MAIL_PORT");
        assertThat(variables.values().stream().filter(variable -> variable.containsKey("value"))
                .map(variable -> variable.get("key")))
                .containsExactlyInAnyOrder("APP_MAIL_MODO", "SPRING_MAIL_HOST", "SPRING_MAIL_PORT");
    }

    @Test
    void elPuertoSmtpNoEstaBloqueadoEnElPlanGratuito() {
        assertThat(String.valueOf(variables.get("SPRING_MAIL_PORT").get("value"))).isNotIn("25", "465", "587");
    }
}
