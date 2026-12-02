package ar.dentaflow.infraestructura.seed;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;

/** Spec seed-demo — "Fin de semana": los días del escenario son siempre hábiles (C-26, design D7). */
class CalendarioDelEscenarioTest {

    @Test
    void unMiercolesEsHoyYElAnteriorEsElMartes() {
        CalendarioDelEscenario calendario = CalendarioDelEscenario.desde(LocalDate.of(2026, 12, 2));

        assertThat(calendario.anterior()).isEqualTo(LocalDate.of(2026, 12, 1));
        assertThat(calendario.hoy()).isEqualTo(LocalDate.of(2026, 12, 2));
        assertThat(calendario.siguiente(1)).isEqualTo(LocalDate.of(2026, 12, 3));
        assertThat(calendario.siguiente(2)).isEqualTo(LocalDate.of(2026, 12, 4));
    }

    @Test
    void unLunesTieneElViernesAnteriorComoDiaPrevio() {
        CalendarioDelEscenario calendario = CalendarioDelEscenario.desde(LocalDate.of(2026, 12, 7));

        assertThat(calendario.anterior()).isEqualTo(LocalDate.of(2026, 12, 4));
        assertThat(calendario.hoy()).isEqualTo(LocalDate.of(2026, 12, 7));
    }

    @Test
    void unSabadoUbicaHoyEnElLunesSiguiente() {
        CalendarioDelEscenario calendario = CalendarioDelEscenario.desde(LocalDate.of(2026, 12, 5));

        assertThat(calendario.hoy()).isEqualTo(LocalDate.of(2026, 12, 7));
        assertThat(calendario.anterior()).isEqualTo(LocalDate.of(2026, 12, 4));
    }

    @Test
    void unViernesSaltaElFinDeSemanaParaLosDiasSiguientes() {
        CalendarioDelEscenario calendario = CalendarioDelEscenario.desde(LocalDate.of(2026, 12, 4));

        assertThat(calendario.siguiente(1)).isEqualTo(LocalDate.of(2026, 12, 7));
        assertThat(calendario.siguiente(2)).isEqualTo(LocalDate.of(2026, 12, 8));
    }
}
