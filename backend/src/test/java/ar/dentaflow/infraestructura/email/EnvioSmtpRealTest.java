package ar.dentaflow.infraestructura.email;

import static org.assertj.core.api.Assertions.assertThat;

import ar.dentaflow.dominio.notificaciones.EnviadorDeEmail;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import com.icegreen.greenmail.configuration.GreenMailConfiguration;
import com.icegreen.greenmail.junit5.GreenMailExtension;
import com.icegreen.greenmail.util.GreenMailUtil;
import com.icegreen.greenmail.util.ServerSetupTest;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.RegisterExtension;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.autoconfigure.mail.MailSenderAutoConfiguration;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

/**
 * Spec correo-transaccional (C-30) — "Remitente con el nombre de la marca": envío real por SMTP contra un servidor en
 * memoria dentro de la JVM (GreenMail, design D7), sin Docker ni credenciales reales. STARTTLS se apaga solo acá.
 */
class EnvioSmtpRealTest {

    private static final String USUARIO = "prueba-smtp";
    private static final String CONTRASENA = "clave-de-prueba";

    @RegisterExtension
    static final GreenMailExtension SMTP = new GreenMailExtension(ServerSetupTest.SMTP)
            .withConfiguration(GreenMailConfiguration.aConfig().withUser(USUARIO, CONTRASENA));

    private final ApplicationContextRunner contexto = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(MailSenderAutoConfiguration.class))
            .withUserConfiguration(ConfiguracionEmail.class)
            .withPropertyValues("app.mail.modo=smtp", "spring.mail.host=localhost",
                    "spring.mail.port=" + ServerSetupTest.SMTP.getPort(), "spring.mail.username=" + USUARIO,
                    "spring.mail.password=" + CONTRASENA, "spring.mail.properties.mail.smtp.auth=true",
                    "spring.mail.properties.mail.smtp.starttls.enable=false",
                    "app.mail.from=turnos@consultorio-sonrisas.com.ar");

    @Test
    void entregaElCorreoConElRemitenteDeLaMarcaYAmbasVersiones() {
        contexto.run(ctx -> {
            assertThat(ctx).hasNotFailed();
            ctx.getBean(EnviadorDeEmail.class).enviar(new MensajeEmail("paciente@example.com",
                    "Tu turno del 02/12/2026 10:00: confirmá tu asistencia", "Hola, Carla: texto plano",
                    "<!DOCTYPE html><html lang=\"es\"><body><p>Hola, Carla</p></body></html>"));

            assertThat(SMTP.waitForIncomingEmail(5000, 1)).isTrue();
            MimeMessage recibido = SMTP.getReceivedMessages()[0];
            InternetAddress remitente = (InternetAddress) recibido.getFrom()[0];
            assertThat(remitente.getPersonal()).isEqualTo("DentaFlow");
            assertThat(remitente.getAddress()).isEqualTo("turnos@consultorio-sonrisas.com.ar");
            assertThat(recibido.getAllRecipients()).extracting(Object::toString)
                    .containsExactly("paciente@example.com");
            assertThat(recibido.getSubject()).isEqualTo("Tu turno del 02/12/2026 10:00: confirmá tu asistencia");
            String cuerpo = GreenMailUtil.getBody(recibido);
            assertThat(cuerpo).contains("text/plain").contains("text/html").containsIgnoringCase("utf-8");
        });
    }
}
