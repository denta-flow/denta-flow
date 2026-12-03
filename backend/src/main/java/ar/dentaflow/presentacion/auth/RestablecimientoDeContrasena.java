package ar.dentaflow.presentacion.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Token del enlace y contraseña nueva (C-29), con la política del alta de usuarios. */
public record RestablecimientoDeContrasena(
        @NotBlank(message = "El enlace no es válido o venció. Pedí uno nuevo.")
        @Size(max = 100, message = "El enlace no es válido o venció. Pedí uno nuevo.")
        String token,
        @NotBlank(message = "La contraseña es obligatoria")
        @Size(min = 8, max = 72, message = "La contraseña debe tener entre 8 y 72 caracteres")
        String contrasena) {

    /** Sin el token ni la contraseña, por si el objeto termina en un log. */
    @Override
    public String toString() {
        return "RestablecimientoDeContrasena[]";
    }
}
