package ar.dentaflow.presentacion.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Pedido del enlace para restablecer la contraseña (C-29). El dominio normaliza el email. */
public record PedidoDeRecuperacion(
        @NotBlank(message = "El email es obligatorio")
        @Size(max = 254, message = "El email no puede superar los 254 caracteres")
        @Pattern(regexp = "\\s*[^@\\s]+@[^@\\s]+\\s*", message = "El email no tiene un formato válido")
        String email) {

    /** Sin el email, por si el objeto termina en un log. */
    @Override
    public String toString() {
        return "PedidoDeRecuperacion[]";
    }
}
