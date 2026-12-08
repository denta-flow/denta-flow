package ar.dentaflow.aplicacion.usuarios;

/**
 * Ingreso con la contraseña correcta de un usuario activo que todavía no confirmó su email (C-32, design D5). Solo
 * se lanza después de validar la contraseña, así no revela qué emails existen.
 */
public class EmailNoVerificadoException extends RuntimeException {

    public static final String MENSAJE =
            "Tenés que confirmar tu email antes de ingresar. Buscá el correo de verificación que te enviamos.";

    public EmailNoVerificadoException() {
        super(MENSAJE);
    }
}
