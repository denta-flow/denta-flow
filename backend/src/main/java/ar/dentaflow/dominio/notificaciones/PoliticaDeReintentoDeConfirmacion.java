package ar.dentaflow.dominio.notificaciones;

import java.time.Duration;
import java.time.Instant;

/**
 * Cuándo corresponde el segundo aviso de un turno que sigue pendiente (C-22, RN-NO-03, design D1): cuando su
 * recordatorio se envió hace X horas o más. Java puro. Los reintentos por falla siguen las reglas de
 * {@link PoliticaDeRecordatorio}.
 */
public class PoliticaDeReintentoDeConfirmacion {

    /** Último instante de envío del recordatorio que habilita el segundo aviso: {@code ahora − plazo}. */
    public Instant limite(Instant ahora, Duration plazo) {
        if (plazo.isNegative() || plazo.isZero()) {
            throw new IllegalArgumentException("El plazo del segundo aviso debe ser positivo");
        }
        return ahora.minus(plazo);
    }

    /** {@code true} si un recordatorio enviado en {@code recordatorioEnviadoEn} ya habilita el segundo aviso. */
    public boolean corresponde(Instant recordatorioEnviadoEn, Instant ahora, Duration plazo) {
        return !recordatorioEnviadoEn.isAfter(limite(ahora, plazo));
    }
}
