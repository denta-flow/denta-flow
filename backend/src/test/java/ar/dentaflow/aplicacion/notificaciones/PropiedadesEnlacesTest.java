package ar.dentaflow.aplicacion.notificaciones;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.Configuration;

/** Spec configuracion-entorno — "Configuración de email inválida detiene el arranque" (URL pública). */
class PropiedadesEnlacesTest {

    @Configuration(proxyBeanMethods = false)
    @EnableConfigurationProperties(PropiedadesEnlaces.class)
    static class Config {
    }

    private final ApplicationContextRunner contexto = new ApplicationContextRunner()
            .withUserConfiguration(Config.class);

    @Test
    void unaUrlRelativaNoArranca() {
        contexto.withPropertyValues("app.enlaces.base-url=turnos.example").run(ctx -> {
            assertThat(ctx).hasFailed();
            assertThat(ctx.getStartupFailure()).rootCause()
                    .hasMessageContaining("APP_BASE_URL")
                    .hasMessageContaining("absoluta");
        });
    }

    @Test
    void otroEsquemaNoArranca() {
        contexto.withPropertyValues("app.enlaces.base-url=ftp://turnos.example")
                .run(ctx -> assertThat(ctx).hasFailed());
    }

    @Test
    void sinValorNoArranca() {
        contexto.run(ctx -> assertThat(ctx).hasFailed());
    }

    @Test
    void quitaLaBarraFinal() {
        contexto.withPropertyValues("app.enlaces.base-url=https://turnos.example/").run(ctx -> {
            assertThat(ctx).hasNotFailed();
            assertThat(ctx.getBean(PropiedadesEnlaces.class).baseUrl()).isEqualTo("https://turnos.example");
        });
    }

    @Test
    void conservaUnaRutaBase() {
        contexto.withPropertyValues("app.enlaces.base-url=http://localhost:5173/app//")
                .run(ctx -> assertThat(ctx.getBean(PropiedadesEnlaces.class).baseUrl())
                        .isEqualTo("http://localhost:5173/app"));
    }

    // C-30 (design D4; spec correo-transaccional "Enlaces armados con APP_BASE_URL").

    @Test
    void elEnlaceDeRecuperacionUsaLaBaseSinBarraFinal() {
        PropiedadesEnlaces enlaces = new PropiedadesEnlaces("https://turnos.consultorio.com.ar/");

        assertThat(enlaces.restablecerContrasena("abc_123-XYZ"))
                .isEqualTo("https://turnos.consultorio.com.ar/restablecer-contrasena?token=abc_123-XYZ");
    }

    @Test
    void elEnlaceDeAceptacionCodificaElToken() {
        PropiedadesEnlaces enlaces = new PropiedadesEnlaces("http://localhost:5173/app");

        assertThat(enlaces.aceptarOferta("a+b/c="))
                .isEqualTo("http://localhost:5173/app/lista-espera/aceptar?token=a%2Bb%2Fc%3D");
    }
}
