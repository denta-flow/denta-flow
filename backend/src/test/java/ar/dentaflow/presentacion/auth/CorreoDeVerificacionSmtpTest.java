package ar.dentaflow.presentacion.auth;

import static org.assertj.core.api.Assertions.assertThat;

import ar.dentaflow.aplicacion.usuarios.ServicioDeUsuarios;
import ar.dentaflow.dominio.usuarios.Rol;
import com.icegreen.greenmail.configuration.GreenMailConfiguration;
import com.icegreen.greenmail.junit5.GreenMailExtension;
import com.icegreen.greenmail.util.ServerSetupTest;
import jakarta.mail.Multipart;
import jakarta.mail.Part;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.RegisterExtension;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

/**
 * C-32, spec verificacion-email-personal "Correo de verificación" por SMTP real en memoria (GreenMail, sin Docker ni
 * credenciales reales): multipart con HTML y texto, el remitente configurado y el enlace armado con APP_BASE_URL.
 */
@SpringBootTest(properties = {"app.mail.modo=smtp", "app.mail.from=turnos@consultorio-sonrisas.com.ar",
        "app.enlaces.base-url=https://turnos.consultorio-sonrisas.example/",
        "spring.mail.host=localhost", "spring.mail.port=3025", "spring.mail.username=prueba-smtp",
        "spring.mail.password=clave-de-prueba", "spring.mail.properties.mail.smtp.auth=true",
        "spring.mail.properties.mail.smtp.starttls.enable=false",
        "spring.mail.properties.mail.smtp.starttls.required=false"})
@ActiveProfiles("test")
class CorreoDeVerificacionSmtpTest {

    private static final String EMAIL = "verifica-smtp@example.com";

    @RegisterExtension
    static final GreenMailExtension SMTP = new GreenMailExtension(ServerSetupTest.SMTP)
            .withConfiguration(GreenMailConfiguration.aConfig().withUser("prueba-smtp", "clave-de-prueba"));

    @Autowired
    private ServicioDeUsuarios usuarios;

    @Autowired
    private JdbcTemplate jdbc;

    @AfterEach
    void limpiar() {
        jdbc.update("DELETE FROM usuario WHERE email = ?", EMAIL);
    }

    @Test
    void elCorreoDeVerificacionLlegaPorSmtpConHtmlTextoYElEnlace() throws Exception {
        usuarios.crear(EMAIL, "contrasena-valida", Rol.RECEPCION, null);

        assertThat(SMTP.waitForIncomingEmail(5000, 1)).isTrue();
        MimeMessage correo = SMTP.getReceivedMessagesForDomain("example.com")[0];
        assertThat(((InternetAddress) correo.getFrom()[0]).getAddress()).isEqualTo("turnos@consultorio-sonrisas.com.ar");
        assertThat(correo.getSubject()).containsIgnoringCase("verific");
        List<String> tipos = new ArrayList<>();
        StringBuilder texto = new StringBuilder();
        recorrer(correo, tipos, texto);
        assertThat(tipos).anyMatch(tipo -> tipo.startsWith("text/html"))
                .anyMatch(tipo -> tipo.startsWith("text/plain"));
        assertThat(texto.toString())
                .containsPattern("https://turnos\\.consultorio-sonrisas\\.example/verificar-email\\?token=[A-Za-z0-9_-]{43}");
    }

    private static void recorrer(Part parte, List<String> tipos, StringBuilder texto) throws Exception {
        if (parte.isMimeType("multipart/*")) {
            Multipart partes = (Multipart) parte.getContent();
            for (int i = 0; i < partes.getCount(); i++) {
                recorrer(partes.getBodyPart(i), tipos, texto);
            }
            return;
        }
        tipos.add(parte.getContentType().toLowerCase());
        if (parte.isMimeType("text/*")) {
            texto.append(parte.getContent());
        }
    }
}
