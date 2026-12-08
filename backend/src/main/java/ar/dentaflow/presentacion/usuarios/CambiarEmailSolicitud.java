package ar.dentaflow.presentacion.usuarios;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Email nuevo de otro usuario (C-32, design D6); el dominio lo normaliza y valida su formato. */
public record CambiarEmailSolicitud(
        @NotBlank(message = "El email es obligatorio")
        @Email(message = "El email no tiene un formato válido")
        @Size(max = 254, message = "El email no puede superar los 254 caracteres")
        String email) {
}
