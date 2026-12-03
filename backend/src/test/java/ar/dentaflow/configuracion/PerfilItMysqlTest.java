package ar.dentaflow.configuracion;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.boot.env.YamlPropertySourceLoader;
import org.springframework.core.env.PropertySource;
import org.springframework.core.io.ClassPathResource;

/**
 * Spec configuracion-entorno (C-31), "Pruebas sin correos reales": el perfil {@code it-mysql} lee el {@code .env}
 * local, que puede tener {@code APP_MAIL_MODO=smtp}.
 */
class PerfilItMysqlTest {

    @Test
    void fuerzaElCorreoSimuladoYSincrono() throws Exception {
        PropertySource<?> perfil = new YamlPropertySourceLoader()
                .load("it-mysql", new ClassPathResource("application-it-mysql.yml")).getFirst();

        assertThat(perfil.getProperty("app.mail.modo")).isEqualTo("simulado");
        assertThat(perfil.getProperty("app.notificaciones.asincronico")).isEqualTo(false);
    }
}
