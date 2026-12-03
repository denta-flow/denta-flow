package ar.dentaflow.aplicacion.notificaciones;

import java.time.Duration;
import java.util.Optional;

/**
 * Lo que los correos cuentan del consultorio (C-30): horario de atención (vacío si no hay), plazo de gestión online,
 * contacto, enlace de WhatsApp si está configurado y la página de reservas.
 */
public record DatosDelConsultorio(String horarios, Duration anticipacionMinima, String contacto,
        Optional<String> whatsapp, String reservar) {
}
