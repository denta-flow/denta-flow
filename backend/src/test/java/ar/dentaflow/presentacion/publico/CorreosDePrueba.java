package ar.dentaflow.presentacion.publico;

import jakarta.mail.Multipart;
import jakarta.mail.Part;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Lectura de los correos que recibe GreenMail en los tests. */
final class CorreosDePrueba {

    private CorreosDePrueba() {
    }

    /** Texto de todas las partes del mensaje (texto plano y HTML), ya decodificado. */
    static String textoDe(Part parte) throws Exception {
        Object contenido = parte.getContent();
        if (contenido instanceof Multipart partes) {
            StringBuilder texto = new StringBuilder();
            for (int i = 0; i < partes.getCount(); i++) {
                texto.append(textoDe(partes.getBodyPart(i)));
            }
            return texto.toString();
        }
        return contenido.toString();
    }

    /** Token del enlace {@code /turno/<token>/<accion>} que el paciente tocaría en el correo. */
    static String tokenDelEnlace(Part correo, String accion) throws Exception {
        Matcher enlace = Pattern.compile("/turno/([A-Za-z0-9_-]+)/" + accion).matcher(textoDe(correo));
        if (!enlace.find()) {
            throw new AssertionError("El correo no tiene el enlace para " + accion);
        }
        return enlace.group(1);
    }
}
