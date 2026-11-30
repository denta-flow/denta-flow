package ar.dentaflow.aplicacion.agenda;

import static org.assertj.core.api.Assertions.assertThat;

import ar.dentaflow.dominio.notificaciones.EstadoNotificacion;
import ar.dentaflow.dominio.turnos.EstadoTurno;
import ar.dentaflow.dominio.turnos.OrigenTurno;
import java.time.Instant;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** Spec agenda-interna — "Datos de cada turno en la agenda", marca {@code sinConfirmar} (C-22 design D7). */
class FilaDeAgendaTest {

    private static FilaDeAgenda fila(EstadoTurno estado, EstadoNotificacion reintento) {
        Instant inicio = Instant.parse("2031-03-04T12:00:00Z");
        return new FilaDeAgenda(1L, inicio, inicio.plusSeconds(1800), estado, OrigenTurno.ONLINE, false, "Ana",
                "Ejemplo", 2L, "Consulta", 3L, "Laura", "Ejemplo", 4L, "Sillón 1", reintento);
    }

    @ParameterizedTest
    @CsvSource(nullValues = "NINGUNO", value = {
            "PENDIENTE, ENVIADA, true",
            "PENDIENTE, FALLIDA, true",
            "PENDIENTE, EN_CURSO, true",
            "PENDIENTE, OMITIDA, false",
            "PENDIENTE, NINGUNO, false",
            "CONFIRMADO, ENVIADA, false",
            "CANCELADO, ENVIADA, false",
            "ASISTIO, FALLIDA, false",
            "CONFIRMADO, NINGUNO, false"})
    void sinConfirmarSoloSiSiguePendienteYYaSeDisparoElSegundoAviso(EstadoTurno estado, EstadoNotificacion reintento,
            boolean esperado) {
        assertThat(fila(estado, reintento).sinConfirmar()).isEqualTo(esperado);
    }
}
