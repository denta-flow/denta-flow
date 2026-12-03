package ar.dentaflow.infraestructura.email;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** Spec correo-transaccional — "Configuración SMTP validada al arrancar" y "Arranque SMTP informado sin credenciales". */
class ValidadorDeConfiguracionSmtpTest {

    private static final String HOST = "smtp-relay.brevo.com";
    private static final String USUARIO = "cuenta123@smtp-brevo.com";
    private static final String CONTRASENA = "claveSecreta123";
    private static final String REMITENTE = "turnos@consultorio-sonrisas.com.ar";

    @Test
    void unaConfiguracionCompletaEsValida() {
        assertThatCode(() -> ValidadorDeConfiguracionSmtp.validar(HOST, "587", USUARIO, CONTRASENA, REMITENTE))
                .doesNotThrowAnyException();
    }

    @Test
    void localhostSeAdmiteParaUnServidorDePrueba() {
        assertThatCode(() -> ValidadorDeConfiguracionSmtp.validar("localhost", "3025", "prueba", "prueba", REMITENTE))
                .doesNotThrowAnyException();
    }

    @Test
    void faltanUsuarioYContrasenaYSeNombranAmbas() {
        assertThatThrownBy(() -> ValidadorDeConfiguracionSmtp.validar(HOST, "587", " ", null, REMITENTE))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("SPRING_MAIL_USERNAME")
                .hasMessageContaining("SPRING_MAIL_PASSWORD")
                .hasMessageNotContaining("SPRING_MAIL_HOST");
    }

    @Test
    void faltaElServidor() {
        assertThatThrownBy(() -> ValidadorDeConfiguracionSmtp.validar(null, "587", USUARIO, CONTRASENA, REMITENTE))
                .hasMessageContaining("SPRING_MAIL_HOST");
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "cero", "0", "70000", "-1"})
    void unPuertoInvalidoNombraLaVariable(String puerto) {
        assertThatThrownBy(() -> ValidadorDeConfiguracionSmtp.validar(HOST, puerto, USUARIO, CONTRASENA, REMITENTE))
                .hasMessageContaining("SPRING_MAIL_PORT");
    }

    @ParameterizedTest
    @ValueSource(strings = {"smtp.proveedor.example", "smtp.example.com", "mail.EXAMPLE.org", "smtp.prueba.test",
            "smtp.consultorio.invalid", "smtp.dentaflow.local"})
    void unServidorDeEjemploNoSirve(String host) {
        assertThatThrownBy(() -> ValidadorDeConfiguracionSmtp.validar(host, "587", USUARIO, CONTRASENA, REMITENTE))
                .hasMessageContaining("SPRING_MAIL_HOST");
    }

    @ParameterizedTest
    @ValueSource(strings = {"turnos@dentaflow.local", "turnos@consultorio.example", "no-es-un-email", " "})
    void unRemitenteDeEjemploOInvalidoNombraAppMailFrom(String remitente) {
        assertThatThrownBy(() -> ValidadorDeConfiguracionSmtp.validar(HOST, "587", USUARIO, CONTRASENA, remitente))
                .hasMessageContaining("APP_MAIL_FROM");
    }

    @Test
    void elMensajeNombraTodoJuntoYNoMuestraValores() {
        assertThatThrownBy(() -> ValidadorDeConfiguracionSmtp.validar("smtp.proveedor.example", "cero", USUARIO, "",
                "turnos@dentaflow.local"))
                .hasMessageContaining("SPRING_MAIL_HOST")
                .hasMessageContaining("SPRING_MAIL_PORT")
                .hasMessageContaining("SPRING_MAIL_PASSWORD")
                .hasMessageContaining("APP_MAIL_FROM")
                .hasMessageNotContaining("smtp.proveedor.example")
                .hasMessageNotContaining("cuenta123")
                .hasMessageNotContaining("dentaflow.local");
    }

    @Test
    void elMensajeNoMuestraLaContrasenaNiElUsuario() {
        assertThatThrownBy(() -> ValidadorDeConfiguracionSmtp.validar("", "587", USUARIO, CONTRASENA, REMITENTE))
                .hasMessageNotContaining(CONTRASENA)
                .hasMessageNotContaining(USUARIO);
    }

    @Test
    void elUsuarioSeEnmascaraDejandoSoloElDominio() {
        assertThat(ValidadorDeConfiguracionSmtp.usuarioEnmascarado(USUARIO)).isEqualTo("***@smtp-brevo.com");
        assertThat(ValidadorDeConfiguracionSmtp.usuarioEnmascarado("apikey")).isEqualTo("***");
        assertThat(ValidadorDeConfiguracionSmtp.usuarioEnmascarado(null)).isEqualTo("***");
    }
}
