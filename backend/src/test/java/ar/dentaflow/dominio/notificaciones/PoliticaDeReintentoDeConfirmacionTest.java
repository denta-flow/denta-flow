package ar.dentaflow.dominio.notificaciones;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;

/** Spec recordatorios-turnos — "Segundo aviso si el paciente no confirma" (C-22 design D1 y D4), en Java puro. */
class PoliticaDeReintentoDeConfirmacionTest {

    private static final Instant AHORA = Instant.parse("2026-12-01T18:00:00Z");
    private final PoliticaDeReintentoDeConfirmacion politica = new PoliticaDeReintentoDeConfirmacion();

    @Test
    void elLimiteEsAhoraMenosElPlazo() {
        assertThat(politica.limite(AHORA, Duration.ofHours(6))).isEqualTo(Instant.parse("2026-12-01T12:00:00Z"));
    }

    @Test
    void unRecordatorioEnviadoJustoEnElLimiteCalifica() {
        assertThat(politica.corresponde(Instant.parse("2026-12-01T12:00:00Z"), AHORA, Duration.ofHours(6))).isTrue();
    }

    @Test
    void unRecordatorioEnviadoUnSegundoDespuesDelLimiteNoCalifica() {
        assertThat(politica.corresponde(Instant.parse("2026-12-01T12:00:01Z"), AHORA, Duration.ofHours(6))).isFalse();
    }

    @Test
    void elPlazoDebeSerPositivo() {
        assertThatThrownBy(() -> politica.limite(AHORA, Duration.ZERO)).isInstanceOf(IllegalArgumentException.class);
    }
}
