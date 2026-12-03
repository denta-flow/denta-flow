package ar.dentaflow.configuracion;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import ar.dentaflow.DentaFlowApplication;
import ar.dentaflow.dominio.notificaciones.EnviadorDeEmail;
import ar.dentaflow.infraestructura.email.EnviadorDeEmailSmtp;
import ar.dentaflow.infraestructura.seed.SeedRecursosDemo;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Spec configuracion-entorno (C-19), "Perfil de despliegue": el perfil {@code prod} toma todo de variables
 * de entorno, no carga la demo salvo {@code APP_SEED_DEMO=true} y falla nombrando la variable que falta.
 * Se arranca la aplicación real con el perfil {@code prod} contra H2 en modo MySQL (sin red ni Docker).
 */
class PerfilProdTest {

    private static final String SECRETO = "clave-solo-para-pruebas-del-perfil-prod-0123456789";

    private static List<String> variablesBase() {
        List<String> variables = new ArrayList<>(List.of(
                "SPRING_DATASOURCE_URL=jdbc:h2:mem:prod-" + UUID.randomUUID()
                        + ";MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
                "SPRING_DATASOURCE_USERNAME=sa",
                "SPRING_DATASOURCE_PASSWORD=",
                "spring.datasource.driver-class-name=org.h2.Driver",
                "AUTH_SECRET=" + SECRETO,
                "app.seed.admin=false",
                "server.port=0"));
        return variables;
    }

    /**
     * Surefire activa el perfil {@code test} por propiedad de sistema; los argumentos de línea de comandos
     * tienen más prioridad, así que el perfil queda solo en {@code prod}, como en Render.
     */
    private static ConfigurableApplicationContext arrancar(List<String> variables) {
        List<String> argumentos = new ArrayList<>();
        argumentos.add("--spring.profiles.active=prod");
        variables.forEach(variable -> argumentos.add("--" + variable));
        return new SpringApplicationBuilder(DentaFlowApplication.class).run(argumentos.toArray(String[]::new));
    }

    private static int profesionales(ConfigurableApplicationContext contexto) {
        Integer cantidad = contexto.getBean(JdbcTemplate.class)
                .queryForObject("SELECT COUNT(*) FROM profesional", Integer.class);
        return cantidad == null ? 0 : cantidad;
    }

    @Test
    void sinSeedDemoNoCargaDatosDeDemostracion() {
        try (ConfigurableApplicationContext contexto = arrancar(variablesBase())) {
            assertThat(profesionales(contexto)).isZero();
            assertThat(contexto.getBeansOfType(SeedRecursosDemo.class)).isEmpty();
        }
    }

    @Test
    void conSeedDemoCargaLaDemoUnaSolaVez() throws Exception {
        List<String> variables = variablesBase();
        variables.add("APP_SEED_DEMO=true");
        try (ConfigurableApplicationContext contexto = arrancar(variables)) {
            assertThat(profesionales(contexto)).isEqualTo(3);

            contexto.getBean(SeedRecursosDemo.class).run(new DefaultApplicationArguments());

            assertThat(profesionales(contexto)).isEqualTo(3);
        }
    }

    @Test
    void sinUrlDeLaBaseFallaNombrandoLaVariable() {
        List<String> variables = variablesBase();
        variables.removeIf(variable -> variable.startsWith("SPRING_DATASOURCE_URL="));

        assertThatThrownBy(() -> arrancar(variables).close())
                .hasStackTraceContaining("SPRING_DATASOURCE_URL");
    }

    @Test
    void sinClaveDeFirmaFallaNombrandoLaVariableSinMostrarValores() {
        List<String> variables = variablesBase();
        variables.removeIf(variable -> variable.startsWith("AUTH_SECRET="));

        assertThatThrownBy(() -> arrancar(variables).close())
                .hasStackTraceContaining("AUTH_SECRET")
                .satisfies(error -> assertThat(stackTrace(error)).doesNotContain("SPRING_DATASOURCE_PASSWORD="));
    }

    /** Spec configuracion-entorno (C-31), "Arranque con las variables de la nube": las mismas que pide render.yaml. */
    @Test
    void conTodasLasVariablesDeLaNubeQuedaListaParaRecibirPedidos() throws Exception {
        List<String> variables = variablesBase();
        variables.remove("app.seed.admin=false");
        variables.addAll(List.of(
                "APP_ADMIN_EMAIL=admin@consultorio-sonrisas.com.ar",
                "APP_ADMIN_PASSWORD=contrasena-solo-de-prueba",
                "APP_BASE_URL=https://turnos.example",
                "APP_CORS_ORIGINS=https://vista-previa.example, https://otra.example",
                "APP_SEED_DEMO=false",
                "APP_MAIL_MODO=smtp",
                "SPRING_MAIL_HOST=smtp-relay.brevo.com",
                "SPRING_MAIL_PORT=2525",
                "SPRING_MAIL_USERNAME=cuenta123@smtp-brevo.com",
                "SPRING_MAIL_PASSWORD=clave-solo-de-prueba",
                "APP_MAIL_FROM=turnos@consultorio-sonrisas.com.ar",
                "APP_TAREAS_TOKEN=token-solo-para-pruebas-0123456789-abcdef"));

        try (ConfigurableApplicationContext contexto = arrancar(variables)) {
            String api = "http://localhost:" + contexto.getEnvironment().getProperty("local.server.port");

            HttpResponse<String> salud = pedir(HttpRequest.newBuilder(URI.create(api + "/actuator/health")));
            assertThat(salud.statusCode()).isEqualTo(200);
            assertThat(salud.body()).isEqualTo("{\"status\":\"UP\"}");

            assertThat(contexto.getBean(JdbcTemplate.class).queryForObject(
                    "SELECT COUNT(*) FROM usuario WHERE rol = 'administrador'", Integer.class)).isEqualTo(1);
            assertThat(contexto.getBean(EnviadorDeEmail.class)).isInstanceOf(EnviadorDeEmailSmtp.class);

            for (String origen : List.of("https://turnos.example", "https://vista-previa.example",
                    "https://otra.example")) {
                assertThat(consultaPrevia(api, origen).headers().firstValue("Access-Control-Allow-Origin"))
                        .as(origen).contains(origen);
            }
            assertThat(consultaPrevia(api, "https://malicioso.example").statusCode()).isEqualTo(403);
        }
    }

    /** Render deja definida y vacía una variable sin valor: el frontend de APP_BASE_URL tiene que seguir entrando. */
    @Test
    void conAppCorsOriginsVaciaSigueEntrandoElFrontend() throws Exception {
        List<String> variables = variablesBase();
        variables.addAll(List.of("APP_BASE_URL=https://turnos.example", "APP_CORS_ORIGINS="));

        try (ConfigurableApplicationContext contexto = arrancar(variables)) {
            String api = "http://localhost:" + contexto.getEnvironment().getProperty("local.server.port");

            assertThat(consultaPrevia(api, "https://turnos.example").headers()
                    .firstValue("Access-Control-Allow-Origin")).contains("https://turnos.example");
        }
    }

    private static HttpResponse<String> consultaPrevia(String api, String origen) throws Exception {
        return pedir(HttpRequest.newBuilder(URI.create(api + "/api/auth/yo"))
                .method("OPTIONS", HttpRequest.BodyPublishers.noBody())
                .header("Origin", origen)
                .header("Access-Control-Request-Method", "GET")
                .header("Access-Control-Request-Headers", "Authorization"));
    }

    private static HttpResponse<String> pedir(HttpRequest.Builder pedido) throws Exception {
        return HttpClient.newHttpClient().send(pedido.build(), HttpResponse.BodyHandlers.ofString());
    }

    private static String stackTrace(Throwable error) {
        java.io.StringWriter texto = new java.io.StringWriter();
        error.printStackTrace(new java.io.PrintWriter(texto));
        return texto.toString();
    }
}
