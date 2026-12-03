package ar.dentaflow.infraestructura.email;

import static org.assertj.core.api.Assertions.assertThat;

import ar.dentaflow.dominio.notificaciones.EnviadorDeEmail;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.autoconfigure.mail.MailSenderAutoConfiguration;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

/**
 * Spec configuracion-entorno — "Configuración del email por variables de entorno" y "Configuración de email
 * inválida detiene el arranque" (design D7); spec correo-transaccional (C-30) — "Modo de envío configurable",
 * "Configuración SMTP validada al arrancar" y "Arranque SMTP informado sin credenciales".
 */
@ExtendWith(OutputCaptureExtension.class)
class PropiedadesEmailTest {

    private static final String[] SMTP_COMPLETO = {"app.mail.modo=smtp", "spring.mail.host=smtp-relay.brevo.com",
            "spring.mail.port=587", "spring.mail.username=cuenta123@smtp-brevo.com",
            "spring.mail.password=claveSecreta123", "app.mail.from=turnos@consultorio-sonrisas.com.ar"};

    private final ApplicationContextRunner contexto = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(MailSenderAutoConfiguration.class))
            .withUserConfiguration(ConfiguracionEmail.class);

    @Test
    void sinModoUsaElCanalSimulado() {
        contexto.run(ctx -> {
            assertThat(ctx).hasNotFailed();
            assertThat(ctx.getBean(PropiedadesEmail.class).modo()).isEqualTo(ModoEnvio.SIMULADO);
            assertThat(ctx.getBean(EnviadorDeEmail.class)).isInstanceOf(EnviadorDeEmailSimulado.class);
        });
    }

    @Test
    void enModoSmtpSinServidorNoArrancaYNombraLaVariableSinMostrarLaContrasena() {
        contexto.withPropertyValues("app.mail.modo=smtp", "spring.mail.host=", "spring.mail.password=claveSecreta123")
                .run(ctx -> {
                    assertThat(ctx).hasFailed();
                    assertThat(ctx.getStartupFailure()).rootCause()
                            .hasMessageContaining("SPRING_MAIL_HOST")
                            .hasMessageNotContaining("claveSecreta123");
                });
    }

    @Test
    void enModoSmtpConLaConfiguracionCompletaUsaElAdaptadorSmtp() {
        contexto.withPropertyValues(SMTP_COMPLETO)
                .run(ctx -> {
                    assertThat(ctx).hasNotFailed();
                    assertThat(ctx.getBean(EnviadorDeEmail.class)).isInstanceOf(EnviadorDeEmailSmtp.class);
                });
    }

    @Test
    void enModoSmtpSinCredencialesNoArrancaYNombraAmbasVariables() {
        contexto.withPropertyValues("app.mail.modo=smtp", "spring.mail.host=smtp-relay.brevo.com",
                        "spring.mail.port=587", "app.mail.from=turnos@consultorio-sonrisas.com.ar")
                .run(ctx -> {
                    assertThat(ctx).hasFailed();
                    assertThat(ctx.getStartupFailure()).rootCause()
                            .hasMessageContaining("SPRING_MAIL_USERNAME")
                            .hasMessageContaining("SPRING_MAIL_PASSWORD");
                });
    }

    @Test
    void enModoSmtpConElRemitentePorDefectoNoArranca() {
        contexto.withPropertyValues("app.mail.modo=smtp", "spring.mail.host=smtp-relay.brevo.com",
                        "spring.mail.port=587", "spring.mail.username=cuenta123@smtp-brevo.com",
                        "spring.mail.password=claveSecreta123")
                .run(ctx -> {
                    assertThat(ctx).hasFailed();
                    assertThat(ctx.getStartupFailure()).rootCause().hasMessageContaining("APP_MAIL_FROM");
                });
    }

    @Test
    void enModoSmtpConUnServidorDeEjemploNoArranca() {
        contexto.withPropertyValues(SMTP_COMPLETO).withPropertyValues("spring.mail.host=smtp.proveedor.example")
                .run(ctx -> {
                    assertThat(ctx).hasFailed();
                    assertThat(ctx.getStartupFailure()).rootCause()
                            .hasMessageContaining("SPRING_MAIL_HOST")
                            .hasMessageNotContaining("claveSecreta123");
                });
    }

    @Test
    void alArrancarEnModoSmtpInformaElServidorSinCredenciales(CapturedOutput salida) {
        contexto.withPropertyValues(SMTP_COMPLETO).run(ctx -> assertThat(ctx).hasNotFailed());

        assertThat(salida.getOut())
                .contains("smtp-relay.brevo.com:587")
                .contains("***@smtp-brevo.com")
                .contains("DentaFlow <turnos@consultorio-sonrisas.com.ar>")
                .doesNotContain("cuenta123")
                .doesNotContain("claveSecreta123");
    }

    @Test
    void elModoConsolaUsaElCanalSimulado() {
        contexto.withPropertyValues("app.mail.modo=consola")
                .run(ctx -> {
                    assertThat(ctx).hasNotFailed();
                    assertThat(ctx.getBean(PropiedadesEmail.class).modo()).isEqualTo(ModoEnvio.CONSOLA);
                    assertThat(ctx.getBean(EnviadorDeEmail.class)).isInstanceOf(EnviadorDeEmailSimulado.class);
                });
    }

    @Test
    void unModoDesconocidoNoArranca() {
        contexto.withPropertyValues("app.mail.modo=smpt").run(ctx -> assertThat(ctx).hasFailed());
    }

    @Test
    void unRemitenteInvalidoNoArranca() {
        contexto.withPropertyValues("app.mail.from=no-es-un-email")
                .run(ctx -> {
                    assertThat(ctx).hasFailed();
                    assertThat(ctx.getStartupFailure()).rootCause().hasMessageContaining("APP_MAIL_FROM");
                });
    }

    @Test
    void elRemitentePorDefectoEsValido() {
        contexto.run(ctx -> assertThat(ctx.getBean(PropiedadesEmail.class).from()).contains("@"));
    }
}
