package ar.dentaflow.infraestructura.seed;

import java.time.DayOfWeek;
import java.time.LocalDate;

/**
 * Días hábiles del escenario de demostración (C-26, design D7). "Hoy" es la fecha del consultorio o, en fin de
 * semana, el lunes siguiente; "anterior" es el día hábil previo a ese hoy. Java puro, sin Spring.
 */
public record CalendarioDelEscenario(LocalDate anterior, LocalDate hoy) {

    public static CalendarioDelEscenario desde(LocalDate fechaDelConsultorio) {
        LocalDate hoy = fechaDelConsultorio;
        while (!esHabil(hoy)) {
            hoy = hoy.plusDays(1);
        }
        LocalDate anterior = hoy.minusDays(1);
        while (!esHabil(anterior)) {
            anterior = anterior.minusDays(1);
        }
        return new CalendarioDelEscenario(anterior, hoy);
    }

    /** El n-ésimo día hábil después de hoy (n ≥ 1). */
    public LocalDate siguiente(int n) {
        LocalDate dia = hoy;
        int restantes = n;
        while (restantes > 0) {
            dia = dia.plusDays(1);
            if (esHabil(dia)) {
                restantes--;
            }
        }
        return dia;
    }

    private static boolean esHabil(LocalDate fecha) {
        DayOfWeek dia = fecha.getDayOfWeek();
        return dia != DayOfWeek.SATURDAY && dia != DayOfWeek.SUNDAY;
    }
}
