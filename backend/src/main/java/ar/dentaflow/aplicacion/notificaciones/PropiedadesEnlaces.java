package ar.dentaflow.aplicacion.notificaciones;

import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * URL pública del frontend con la que se arman los enlaces del paciente ({@code app.enlaces.base-url}, que toma
 * {@code APP_BASE_URL}; design D6 y D7). Debe ser absoluta {@code http} o {@code https}: si no, la aplicación no
 * arranca. Se guarda sin barras finales. C-30 (design D4): arma también los enlaces de recuperación de contraseña y
 * de aceptación de ofertas, con el token codificado como componente de URL.
 */
@ConfigurationProperties("app.enlaces")
public record PropiedadesEnlaces(String baseUrl) {

    public PropiedadesEnlaces {
        baseUrl = validar(baseUrl);
    }

    /** {@code <APP_BASE_URL>/restablecer-contrasena?token=<token>} (C-29). */
    public String restablecerContrasena(String token) {
        return baseUrl + "/restablecer-contrasena?token=" + codificar(token);
    }

    /** {@code <APP_BASE_URL>/verificar-email?token=<token>} (C-32). */
    public String verificarEmail(String token) {
        return baseUrl + "/verificar-email?token=" + codificar(token);
    }

    /** {@code <APP_BASE_URL>/lista-espera/aceptar?token=<token>} (C-20). */
    public String aceptarOferta(String token) {
        return baseUrl + "/lista-espera/aceptar?token=" + codificar(token);
    }

    /** {@code <APP_BASE_URL>/reservar}: la reserva pública (C-16). */
    public String reservar() {
        return baseUrl + "/reservar";
    }

    private static String codificar(String token) {
        return URLEncoder.encode(token, StandardCharsets.UTF_8);
    }

    private static String validar(String valor) {
        String error = "APP_BASE_URL debe ser una URL absoluta http o https (por ejemplo https://turnos.example)";
        if (valor == null || valor.isBlank()) {
            throw new IllegalStateException("Falta APP_BASE_URL. " + error);
        }
        String sinBarras = valor.strip().replaceAll("/+$", "");
        URI uri;
        try {
            uri = URI.create(sinBarras);
        } catch (IllegalArgumentException e) {
            throw new IllegalStateException(error);
        }
        String esquema = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
        if (!(esquema.equals("http") || esquema.equals("https")) || uri.getHost() == null) {
            throw new IllegalStateException(error);
        }
        return sinBarras;
    }
}
