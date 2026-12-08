package ar.dentaflow.dominio.usuarios;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import ar.dentaflow.dominio.comun.ValidacionDeDominioException;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;

/** C-32 — spec verificacion-email-personal (design D3): estado de verificación y token de 24 horas. */
class UsuarioVerificacionDeEmailTest {

    private static final String CREDENCIAL = "$2a$10$hashDePruebaQueNoEsUnaContrasenaReal";
    private static final String HASH_1 = "a".repeat(64);
    private static final String HASH_2 = "b".repeat(64);
    private static final Instant AHORA = Instant.parse("2026-12-08T12:00:00.123Z");

    private static Usuario pendiente() {
        return Usuario.nuevo("recepcion@example.com", CREDENCIAL, Rol.RECEPCION, null);
    }

    @Test
    void nuevoNacePendienteYNuevoVerificadoNaceVerificado() {
        assertThat(pendiente().isEmailVerificado()).isFalse();
        assertThat(Usuario.nuevoVerificado("admin@example.com", CREDENCIAL, Rol.ADMINISTRADOR, null)
                .isEmailVerificado()).isTrue();
    }

    @Test
    void pedirVerificacionVenceALas24HorasYReemplazaElTokenAnterior() {
        Usuario usuario = pendiente();

        usuario.pedirVerificacion(HASH_1, AHORA);
        usuario.pedirVerificacion(HASH_2, AHORA.plusSeconds(60));

        assertThat(Usuario.VIGENCIA_VERIFICACION).isEqualTo(Duration.ofHours(24));
        assertThat(usuario.getTokenVerificacionHash()).isEqualTo(HASH_2);
        assertThat(usuario.getTokenVerificacionExpiraEn()).isEqualTo(AHORA.plusSeconds(60).plus(Duration.ofHours(24)));
        assertThat(usuario.isEmailVerificado()).isFalse();
    }

    @Test
    void verificarDentroDelPlazoVerificaYBorraElToken() {
        Usuario usuario = pendiente();
        usuario.pedirVerificacion(HASH_1, AHORA);

        usuario.verificarEmail(AHORA.plus(Duration.ofHours(23)));

        assertThat(usuario.isEmailVerificado()).isTrue();
        assertThat(usuario.getTokenVerificacionHash()).isNull();
        assertThat(usuario.getTokenVerificacionExpiraEn()).isNull();
    }

    @Test
    void verificarVencidoFallaConElMensajeDeEnlaceInvalido() {
        Usuario usuario = pendiente();
        usuario.pedirVerificacion(HASH_1, AHORA);

        assertThatThrownBy(() -> usuario.verificarEmail(AHORA.plus(Duration.ofHours(24)).plusSeconds(60)))
                .isInstanceOf(ValidacionDeDominioException.class)
                .hasMessage(Usuario.ENLACE_DE_VERIFICACION_INVALIDO);
        assertThat(usuario.isEmailVerificado()).isFalse();
    }

    @Test
    void verificarSinTokenFalla() {
        assertThatThrownBy(() -> pendiente().verificarEmail(AHORA))
                .isInstanceOf(ValidacionDeDominioException.class)
                .hasMessage(Usuario.ENLACE_DE_VERIFICACION_INVALIDO);
    }

    @Test
    void elMensajeDeEnlaceInvalidoEsElDeLaSpec() {
        assertThat(Usuario.ENLACE_DE_VERIFICACION_INVALIDO).isEqualTo(
                "El enlace de verificación no es válido o venció. Pedile al administrador que te lo reenvíe.");
    }

    @Test
    void marcarEmailVerificadoBorraElTokenPendiente() {
        Usuario usuario = pendiente();
        usuario.pedirVerificacion(HASH_1, AHORA);

        usuario.marcarEmailVerificado(AHORA);

        assertThat(usuario.isEmailVerificado()).isTrue();
        assertThat(usuario.getTokenVerificacionHash()).isNull();
        assertThat(usuario.getTokenVerificacionExpiraEn()).isNull();
    }

    @Test
    void cambiarEmailConElMismoEmailNormalizadoNoCambiaNada() {
        Usuario usuario = Usuario.nuevoVerificado("recepcion@example.com", CREDENCIAL, Rol.RECEPCION, null);

        boolean cambio = usuario.cambiarEmail("  Recepcion@Example.com ", HASH_1, AHORA);

        assertThat(cambio).isFalse();
        assertThat(usuario.isEmailVerificado()).isTrue();
        assertThat(usuario.getTokenVerificacionHash()).isNull();
        assertThat(usuario.getCredencialCambiadaEn()).isNull();
    }

    @Test
    void cambiarEmailAOtroQuedaPendienteEInvalidaLasSesiones() {
        Usuario usuario = Usuario.nuevoVerificado("recepcion@example.com", CREDENCIAL, Rol.RECEPCION, null);

        boolean cambio = usuario.cambiarEmail("Nueva@Example.com", HASH_1, AHORA);

        assertThat(cambio).isTrue();
        assertThat(usuario.getEmail()).isEqualTo("nueva@example.com");
        assertThat(usuario.isEmailVerificado()).isFalse();
        assertThat(usuario.getTokenVerificacionHash()).isEqualTo(HASH_1);
        assertThat(usuario.getCredencialCambiadaEn()).isEqualTo(Instant.parse("2026-12-08T12:00:00Z"));
        assertThat(usuario.aceptaTokenEmitidoEn(AHORA.minusSeconds(5))).isFalse();
    }

    @Test
    void cambiarEmailAUnoInvalidoFallaSinCambiarNada() {
        Usuario usuario = Usuario.nuevoVerificado("recepcion@example.com", CREDENCIAL, Rol.RECEPCION, null);

        assertThatThrownBy(() -> usuario.cambiarEmail("sin-arroba", HASH_1, AHORA))
                .isInstanceOf(ValidacionDeDominioException.class);
        assertThat(usuario.getEmail()).isEqualTo("recepcion@example.com");
        assertThat(usuario.isEmailVerificado()).isTrue();
    }

    @Test
    void puedeIngresarExigeEstarActivoYVerificado() {
        Usuario verificado = Usuario.nuevoVerificado("a@example.com", CREDENCIAL, Rol.RECEPCION, null);
        assertThat(verificado.puedeIngresar()).isTrue();
        assertThat(pendiente().puedeIngresar()).isFalse();

        verificado.desactivar();
        assertThat(verificado.puedeIngresar()).isFalse();
    }

    @Test
    void huellaDeTokenEsElMismoSha256QueElDeRecuperacion() {
        assertThat(HuellaDeToken.de("abc"))
                .isEqualTo("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")
                .isEqualTo(TokenDeRecuperacion.hashDe("abc"));
    }
}
