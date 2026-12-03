package ar.dentaflow.presentacion.auth;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Solicitud de acceso de una persona nueva del equipo (C-29, spec solicitud-acceso-personal). */
public record PedidoDeAcceso(
        @NotBlank(message = "El nombre es obligatorio")
        @Size(max = 120, message = "El nombre no puede superar los 120 caracteres")
        String nombre,
        @NotBlank(message = "El email es obligatorio")
        @Size(max = 254, message = "El email no puede superar los 254 caracteres")
        @Pattern(regexp = "\\s*[^@\\s]+@[^@\\s]+\\s*", message = "El email no tiene un formato válido")
        String email,
        @NotBlank(message = "La contraseña es obligatoria")
        @Size(min = 8, max = 72, message = "La contraseña debe tener entre 8 y 72 caracteres")
        String contrasena,
        @NotBlank(message = "El rol es obligatorio")
        @Pattern(regexp = "recepcion|profesional", message = "Solo se puede pedir acceso como recepción o profesional")
        @Schema(allowableValues = {"recepcion", "profesional"})
        String rol) {

    /** Sin la contraseña ni datos personales, por si el objeto termina en un log. */
    @Override
    public String toString() {
        return "PedidoDeAcceso[rol=" + rol + "]";
    }
}
