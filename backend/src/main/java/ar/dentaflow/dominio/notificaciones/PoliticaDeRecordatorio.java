package ar.dentaflow.dominio.notificaciones;

import java.time.Duration;
import java.time.Instant;

/**
 * Reglas del recordatorio de turnos (C-18, RN-NO-01, design D4 y D5), en Java puro: qué turnos entran en la
 * ventana y cuándo se vuelve a intentar un envío. Un intento por ejecución, hasta {@value #MAX_INTENTOS} en total.
 */
public class PoliticaDeRecordatorio {

    public static final int MAX_INTENTOS = PoliticaDeReintento.INTENTOS_MAXIMOS;

    /** Una notificación {@code en_curso} sin novedades por más de este tiempo se cuenta como envío interrumpido. */
    public static final Duration VENCIMIENTO_EN_CURSO = Duration.ofMinutes(15);

    private final PoliticaDeReintento reintento = new PoliticaDeReintento();

    /** Turnos que empiezan después de {@code desde} y hasta {@code hasta} inclusive. */
    public record Ventana(Instant desde, Instant hasta) {

        public boolean contiene(Instant inicio) {
            return inicio.isAfter(desde) && !inicio.isAfter(hasta);
        }
    }

    public Ventana ventana(Instant ahora, Duration antelacion) {
        return new Ventana(ahora, ahora.plus(antelacion));
    }

    /**
     * {@code true} si la notificación del recordatorio se puede volver a intentar: {@code fallida} por una falla
     * transitoria con intentos disponibles (misma regla que C-14), o {@code en_curso} vencida con intentos
     * disponibles.
     */
    public boolean puedeReintentar(EstadoNotificacion estado, int intentos, MotivoFallo motivo, Instant actualizadaEn,
            Instant ahora) {
        return switch (estado) {
            case FALLIDA -> reintento.debeReintentar(intentos, motivo);
            case EN_CURSO -> intentos < MAX_INTENTOS && actualizadaEn.isBefore(ahora.minus(VENCIMIENTO_EN_CURSO));
            case ENVIADA, OMITIDA -> false;
        };
    }
}
