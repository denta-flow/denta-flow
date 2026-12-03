package ar.dentaflow.presentacion.auth;

/** Respuesta con un único mensaje para mostrar, igual sea cual sea el resultado interno (C-29, design D2). */
public record MensajeRespuesta(String mensaje) {
}
