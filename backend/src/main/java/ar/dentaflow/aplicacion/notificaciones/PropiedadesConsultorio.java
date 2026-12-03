package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.dominio.notificaciones.EnlaceWhatsapp;
import ar.dentaflow.dominio.notificaciones.TelefonoWhatsapp;
import java.util.Optional;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * WhatsApp del consultorio para el pie de los correos ({@code app.consultorio.whatsapp}, que toma
 * {@code APP_WHATSAPP_CONSULTORIO} o {@code VITE_WHATSAPP_CONSULTORIO}; C-30, design D11). Vacío o inválido: sin enlace.
 */
@ConfigurationProperties("app.consultorio")
public record PropiedadesConsultorio(String whatsapp) {

    private static final String MENSAJE = "Hola, quiero hacer una consulta sobre un turno.";

    /** Enlace {@code wa.me} al consultorio, sin datos del paciente ni del turno. */
    public Optional<String> enlaceDeWhatsapp() {
        if (whatsapp == null) {
            return Optional.empty();
        }
        String numero = whatsapp.strip();
        // Como en el frontend: 54 con 12 o 13 dígitos ya es internacional, aunque falte el +.
        boolean internacionalSinMas = numero.replaceAll("[\\s\\-().]", "").matches("54\\d{10,11}");
        return TelefonoWhatsapp.normalizar(internacionalSinMas ? "+" + numero : numero)
                .map(telefono -> EnlaceWhatsapp.de(telefono, MENSAJE));
    }
}
