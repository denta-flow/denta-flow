package ar.dentaflow.dominio.disponibilidad;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class ResumenDeHorariosTest {

    private static HorarioAtencion rango(long profesional, DayOfWeek dia, String inicio, String fin) {
        return HorarioAtencion.nuevo(profesional, dia, LocalTime.parse(inicio), LocalTime.parse(fin));
    }

    @Test
    void agrupaLosDiasSeguidosConElMismoHorario() {
        List<HorarioAtencion> horarios = new ArrayList<>();
        for (int dia = 1; dia <= 5; dia++) {
            horarios.add(rango(1, DayOfWeek.of(dia), "14:00", "18:00"));
            horarios.add(rango(1, DayOfWeek.of(dia), "09:00", "13:00"));
        }
        horarios.add(rango(1, DayOfWeek.SATURDAY, "09:00", "12:00"));

        assertThat(ResumenDeHorarios.describir(horarios))
                .isEqualTo("lunes a viernes de 09:00 a 13:00 y de 14:00 a 18:00; sábado de 09:00 a 12:00");
    }

    @Test
    void uneLosRangosDeVariosProfesionales() {
        assertThat(ResumenDeHorarios.describir(List.of(
                rango(1, DayOfWeek.MONDAY, "09:00", "13:00"), rango(2, DayOfWeek.MONDAY, "12:00", "16:00"),
                rango(1, DayOfWeek.TUESDAY, "09:00", "16:00"), rango(2, DayOfWeek.THURSDAY, "09:00", "16:00"))))
                .isEqualTo("lunes y martes de 09:00 a 16:00; jueves de 09:00 a 16:00");
    }

    @Test
    void sinHorariosQuedaVacio() {
        assertThat(ResumenDeHorarios.describir(List.of())).isEmpty();
    }
}
