package ar.dentaflow.dominio.usuarios;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import ar.dentaflow.dominio.comun.ConflictoException;
import ar.dentaflow.dominio.comun.ValidacionDeDominioException;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

/**
 * C-29 (specs recuperacion-contrasena, solicitud-acceso-personal y autenticacion-personal "Tokens anteriores a un
 * cambio de credencial"): reglas de la cuenta del personal en Java puro, sin Spring.
 */
class CuentaDelPersonalDominioTest {

    private static final Instant AHORA = Instant.parse("2026-12-02T15:00:00.750Z");

    @Nested
    class TokenDeRecuperacionTest {

        @Test
        void venceALos60MinutosYGuardaSoloElHash() {
            String hash = TokenDeRecuperacion.hashDe("token-de-prueba");
            TokenDeRecuperacion token = TokenDeRecuperacion.nuevo(7L, hash, AHORA);

            assertThat(token.getTokenHash()).hasSize(64).isEqualTo(hash).isNotEqualTo("token-de-prueba");
            assertThat(token.getExpiraEn()).isEqualTo(AHORA.plus(Duration.ofMinutes(60)));
            assertThat(token.vigente(AHORA.plus(Duration.ofMinutes(59)))).isTrue();
            assertThat(token.vigente(AHORA.plus(Duration.ofMinutes(60)))).isFalse();
        }

        @Test
        void elHashEsDeterministaYDistintoPorToken() {
            assertThat(TokenDeRecuperacion.hashDe("a")).isEqualTo(TokenDeRecuperacion.hashDe("a"))
                    .isNotEqualTo(TokenDeRecuperacion.hashDe("b"))
                    .matches("[0-9a-f]{64}");
        }

        @Test
        void sirveUnaSolaVez() {
            TokenDeRecuperacion token = TokenDeRecuperacion.nuevo(7L, TokenDeRecuperacion.hashDe("t"), AHORA);

            token.usar(AHORA.plusSeconds(10));

            assertThat(token.getUsadoEn()).isEqualTo(AHORA.plusSeconds(10));
            assertThat(token.vigente(AHORA.plusSeconds(11))).isFalse();
            assertThatThrownBy(() -> token.usar(AHORA.plusSeconds(12)))
                    .isInstanceOf(ValidacionDeDominioException.class)
                    .hasMessage(TokenDeRecuperacion.ENLACE_INVALIDO);
        }

        @Test
        void unTokenVencidoNoSePuedeUsar() {
            TokenDeRecuperacion token = TokenDeRecuperacion.nuevo(7L, TokenDeRecuperacion.hashDe("t"), AHORA);

            assertThatThrownBy(() -> token.usar(AHORA.plus(Duration.ofMinutes(61))))
                    .isInstanceOf(ValidacionDeDominioException.class)
                    .hasMessage(TokenDeRecuperacion.ENLACE_INVALIDO);
        }

        @Test
        void invalidarLoDejaComoUsado() {
            TokenDeRecuperacion token = TokenDeRecuperacion.nuevo(7L, TokenDeRecuperacion.hashDe("t"), AHORA);

            token.invalidar(AHORA.plusSeconds(5));

            assertThat(token.vigente(AHORA.plusSeconds(6))).isFalse();
        }
    }

    @Nested
    class SolicitudDeAccesoTest {

        private SolicitudDeAcceso pendiente(Rol rol) {
            return SolicitudDeAcceso.nueva("  Ana Pereyra ", " Ana@Example.com ", "$2a$hash", rol, AHORA);
        }

        @Test
        void normalizaNombreYEmailYQuedaPendiente() {
            SolicitudDeAcceso solicitud = pendiente(Rol.RECEPCION);

            assertThat(solicitud.getNombre()).isEqualTo("Ana Pereyra");
            assertThat(solicitud.getEmail()).isEqualTo("ana@example.com");
            assertThat(solicitud.getEstado()).isEqualTo(EstadoSolicitudDeAcceso.PENDIENTE);
            assertThat(solicitud.getRolSolicitado()).isEqualTo(Rol.RECEPCION);
            assertThat(solicitud.getCreadaEn()).isEqualTo(AHORA);
        }

        @Test
        void soloSePuedePedirRecepcionOProfesional() {
            assertThatThrownBy(() -> pendiente(Rol.ADMINISTRADOR))
                    .isInstanceOf(ValidacionDeDominioException.class)
                    .hasMessage("Solo se puede pedir acceso como recepción o profesional");
            assertThat(pendiente(Rol.PROFESIONAL).getRolSolicitado()).isEqualTo(Rol.PROFESIONAL);
        }

        @Test
        void exigeNombreYCredencial() {
            assertThatThrownBy(() -> SolicitudDeAcceso.nueva(" ", "a@example.com", "$2a$hash", Rol.RECEPCION, AHORA))
                    .isInstanceOf(ValidacionDeDominioException.class);
            assertThatThrownBy(() -> SolicitudDeAcceso.nueva("x".repeat(121), "a@example.com", "$2a$hash",
                    Rol.RECEPCION, AHORA)).isInstanceOf(ValidacionDeDominioException.class);
            assertThatThrownBy(() -> SolicitudDeAcceso.nueva("Ana", "a@example.com", " ", Rol.RECEPCION, AHORA))
                    .isInstanceOf(ValidacionDeDominioException.class);
        }

        @Test
        void aprobarYRechazarSoloDesdePendiente() {
            SolicitudDeAcceso aprobada = pendiente(Rol.RECEPCION);
            aprobada.aprobar(1L, AHORA.plusSeconds(60));

            assertThat(aprobada.getEstado()).isEqualTo(EstadoSolicitudDeAcceso.APROBADA);
            assertThat(aprobada.getResueltaPor()).isEqualTo(1L);
            assertThat(aprobada.getResueltaEn()).isEqualTo(AHORA.plusSeconds(60));
            assertThatThrownBy(() -> aprobada.rechazar(1L, AHORA))
                    .isInstanceOf(ConflictoException.class)
                    .hasMessage(SolicitudDeAcceso.YA_RESUELTA);

            SolicitudDeAcceso rechazada = pendiente(Rol.PROFESIONAL);
            rechazada.rechazar(1L, AHORA);
            assertThat(rechazada.getEstado()).isEqualTo(EstadoSolicitudDeAcceso.RECHAZADA);
            assertThatThrownBy(() -> rechazada.aprobar(1L, AHORA)).isInstanceOf(ConflictoException.class);
        }

        @Test
        void elToStringNoMuestraEmailNiCredencial() {
            assertThat(pendiente(Rol.RECEPCION).toString()).doesNotContain("ana@example.com", "$2a$hash", "Pereyra");
        }
    }

    @Nested
    class CambioDeCredencialTest {

        @Test
        void registraElInstanteDelCambioTruncadoASegundos() {
            Usuario usuario = Usuario.nuevo("r@example.com", "$2a$viejo", Rol.RECEPCION, null);
            assertThat(usuario.getCredencialCambiadaEn()).isNull();

            usuario.cambiarCredencial("$2a$nuevo", AHORA);

            assertThat(usuario.getCredencialHash()).isEqualTo("$2a$nuevo");
            assertThat(usuario.getCredencialCambiadaEn()).isEqualTo(Instant.parse("2026-12-02T15:00:00Z"));
        }

        @Test
        void unTokenEmitidoAntesDelCambioNoVale() {
            Usuario usuario = Usuario.nuevo("r@example.com", "$2a$viejo", Rol.RECEPCION, null);
            assertThat(usuario.aceptaTokenEmitidoEn(AHORA.minusSeconds(3600))).isTrue();

            usuario.cambiarCredencial("$2a$nuevo", AHORA);

            assertThat(usuario.aceptaTokenEmitidoEn(Instant.parse("2026-12-02T14:59:59Z"))).isFalse();
            assertThat(usuario.aceptaTokenEmitidoEn(Instant.parse("2026-12-02T15:00:00Z"))).isTrue();
            assertThat(usuario.aceptaTokenEmitidoEn(null)).isFalse();
        }
    }
}
