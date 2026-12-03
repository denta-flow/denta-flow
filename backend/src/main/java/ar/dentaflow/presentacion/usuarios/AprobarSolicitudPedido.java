package ar.dentaflow.presentacion.usuarios;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** Rol con el que el administrador aprueba la solicitud y, si es profesional, el profesional a vincular (C-29). */
public record AprobarSolicitudPedido(
        @NotBlank(message = "El rol es obligatorio")
        @Pattern(regexp = "recepcion|profesional", message = "Solo se puede aprobar como recepción o profesional")
        @Schema(allowableValues = {"recepcion", "profesional"})
        String rol,
        @Schema(description = "Obligatorio solo con el rol profesional")
        Long profesionalId) {
}
