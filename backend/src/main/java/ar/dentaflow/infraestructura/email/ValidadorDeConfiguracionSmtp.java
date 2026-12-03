package ar.dentaflow.infraestructura.email;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Valida la configuración SMTP al arrancar con {@code APP_MAIL_MODO=smtp} (C-30, design D2; spec correo-transaccional
 * "Configuración SMTP validada al arrancar"). Junta todos los problemas en un solo error que nombra las variables de
 * entorno y nunca sus valores: ni el servidor, ni el usuario, ni la contraseña, ni el remitente.
 */
public final class ValidadorDeConfiguracionSmtp {

    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@([^@\\s]+\\.[^@\\s]+)$");
    /** Dominios reservados para ejemplos y redes locales (RFC 2606 y 6762). */
    private static final List<String> SUFIJOS_DE_EJEMPLO = List.of(".example", ".invalid", ".test", ".local");
    private static final List<String> DOMINIOS_DE_EJEMPLO = List.of("example.com", "example.net", "example.org");

    private ValidadorDeConfiguracionSmtp() {
    }

    /** Falla con {@link IllegalStateException} si algún dato falta o es un valor de ejemplo. */
    public static void validar(String host, String puerto, String usuario, String contrasena, String remitente) {
        List<String> problemas = new ArrayList<>();
        if (vacio(host)) {
            problemas.add("SPRING_MAIL_HOST no está definida");
        } else if (!host.strip().equalsIgnoreCase("localhost") && esDeEjemplo(host.strip())) {
            problemas.add("SPRING_MAIL_HOST es un servidor de ejemplo (por ejemplo smtp-relay.brevo.com para Brevo)");
        }
        if (!puertoValido(puerto)) {
            problemas.add("SPRING_MAIL_PORT debe ser un número entre 1 y 65535 (Brevo usa 587)");
        }
        if (vacio(usuario)) {
            problemas.add("SPRING_MAIL_USERNAME no está definida");
        }
        if (vacio(contrasena)) {
            problemas.add("SPRING_MAIL_PASSWORD no está definida");
        }
        var email = remitente == null ? null : EMAIL.matcher(remitente.strip());
        if (email == null || !email.matches()) {
            problemas.add("APP_MAIL_FROM debe ser una dirección de email válida");
        } else if (esDeEjemplo(email.group(1))) {
            problemas.add("APP_MAIL_FROM usa un dominio de ejemplo: definí el remitente verificado en el proveedor");
        }
        if (!problemas.isEmpty()) {
            throw new IllegalStateException("Con APP_MAIL_MODO=smtp la configuración del correo está incompleta: "
                    + String.join("; ", problemas) + ". Ver docs/correo-y-whatsapp.md");
        }
    }

    /** El usuario SMTP para el log: solo el dominio si es un email; si no, nada. */
    public static String usuarioEnmascarado(String usuario) {
        if (usuario == null) {
            return "***";
        }
        int arroba = usuario.lastIndexOf('@');
        return arroba >= 0 && arroba < usuario.length() - 1 ? "***" + usuario.substring(arroba) : "***";
    }

    private static boolean esDeEjemplo(String dominio) {
        String normalizado = dominio.toLowerCase(Locale.ROOT);
        return SUFIJOS_DE_EJEMPLO.stream().anyMatch(normalizado::endsWith)
                || DOMINIOS_DE_EJEMPLO.stream().anyMatch(d -> normalizado.equals(d) || normalizado.endsWith("." + d));
    }

    private static boolean puertoValido(String puerto) {
        if (vacio(puerto)) {
            return false;
        }
        try {
            int numero = Integer.parseInt(puerto.strip());
            return numero >= 1 && numero <= 65535;
        } catch (NumberFormatException e) {
            return false;
        }
    }

    private static boolean vacio(String valor) {
        return valor == null || valor.isBlank();
    }
}
