package ar.dentaflow.dominio.notificaciones;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** Spec recordatorios-turnos — "Selección de turnos a recordar" y "Fallos de envío" (design D4 y D5). Java puro. */
class PoliticaDeRecordatorioTest {

    private static final Instant AHORA = Instant.parse("2026-12-01T12:00:00Z");
    private final PoliticaDeRecordatorio politica = new PoliticaDeRecordatorio();

    @Test
    void laVentanaEmpiezaDespuesDeAhoraYTerminaIncluyendoLaAntelacion() {
        PoliticaDeRecordatorio.Ventana ventana = politica.ventana(AHORA, Duration.ofHours(24));

        assertThat(ventana.desde()).isEqualTo(AHORA);
        assertThat(ventana.hasta()).isEqualTo(Instant.parse("2026-12-02T12:00:00Z"));
        assertThat(ventana.contiene(Instant.parse("2026-12-02T11:00:00Z"))).as("dentro").isTrue();
        assertThat(ventana.contiene(Instant.parse("2026-12-02T12:00:00Z"))).as("borde exacto").isTrue();
        assertThat(ventana.contiene(Instant.parse("2026-12-02T12:00:01Z"))).as("fuera").isFalse();
        assertThat(ventana.contiene(AHORA)).as("empieza ahora").isFalse();
        assertThat(ventana.contiene(AHORA.minusSeconds(60))).as("ya empezado").isFalse();
    }

    @Test
    void laVentanaUsaLaAntelacionRecibida() {
        assertThat(politica.ventana(AHORA, Duration.ofHours(48)).hasta())
                .isEqualTo(Instant.parse("2026-12-03T12:00:00Z"));
    }

    @ParameterizedTest(name = "{0} con {1} intentos, motivo {2}, actualizada hace {3} min → {4}")
    @CsvSource({
            "FALLIDA, 1, CONEXION, 1, true",
            "FALLIDA, 2, DESCONOCIDO, 1, true",
            "FALLIDA, 3, CONEXION, 60, false",
            "FALLIDA, 1, AUTENTICACION, 60, false",
            "FALLIDA, 1, DESTINATARIO, 60, false",
            "EN_CURSO, 1, , 16, true",
            "EN_CURSO, 2, , 16, true",
            "EN_CURSO, 3, , 16, false",
            "EN_CURSO, 1, , 15, false",
            "EN_CURSO, 1, , 14, false",
            "ENVIADA, 1, , 60, false",
            "OMITIDA, 0, , 60, false"})
    void puedeReintentar(EstadoNotificacion estado, int intentos, MotivoFallo motivo, long minutos, boolean esperado) {
        Instant actualizada = AHORA.minus(Duration.ofMinutes(minutos));

        assertThat(politica.puedeReintentar(estado, intentos, motivo, actualizada, AHORA)).isEqualTo(esperado);
    }

    @Test
    void lasConstantesSonLasDelDiseno() {
        assertThat(PoliticaDeRecordatorio.MAX_INTENTOS).isEqualTo(3);
        assertThat(PoliticaDeRecordatorio.VENCIMIENTO_EN_CURSO).isEqualTo(Duration.ofMinutes(15));
    }
}
