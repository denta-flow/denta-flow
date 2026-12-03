package ar.dentaflow.aplicacion.turnos;

import java.time.Duration;

/** Cómo se le explica al paciente hasta cuándo puede cancelar o reprogramar online (RN-CA-01, RN-CA-02, C-30). */
public final class PlazoDeGestionOnline {

    private PlazoDeGestionOnline() {
    }

    /** P. ej. "hasta 24 horas antes del horario del turno"; con anticipación cero, "hasta el horario del turno". */
    public static String describir(Duration anticipacionMinima) {
        long horas = anticipacionMinima.toHours();
        if (horas == 0) {
            return "hasta el horario del turno";
        }
        return "hasta " + horas + (horas == 1 ? " hora" : " horas") + " antes del horario del turno";
    }
}
