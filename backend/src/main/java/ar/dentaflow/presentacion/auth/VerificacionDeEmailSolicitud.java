package ar.dentaflow.presentacion.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Token del enlace de verificación del email (C-32, design D6). */
public record VerificacionDeEmailSolicitud(
        @NotBlank(message = "Falta el token de verificación")
        @Size(max = 128, message = "El enlace de verificación no es válido o venció. Pedile al administrador que te lo reenvíe.")
        String token) {

    /** Sin el token, por si el objeto termina en un log. */
    @Override
    public String toString() {
        return "VerificacionDeEmailSolicitud[]";
    }
}
