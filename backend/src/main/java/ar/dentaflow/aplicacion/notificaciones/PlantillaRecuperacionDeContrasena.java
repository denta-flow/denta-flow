package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import ar.dentaflow.dominio.usuarios.TokenDeRecuperacion;
import org.springframework.stereotype.Component;

/**
 * Email con el enlace para restablecer la contraseña (C-29, spec recuperacion-contrasena). No incluye el rol ni datos
 * del consultorio que no hagan falta; el HTML va escapado y usa el diseño común (C-30, {@link DisenoDeEmail}).
 */
@Component
public class PlantillaRecuperacionDeContrasena {

    public MensajeEmail armar(String destinatario, String enlace) {
        long minutos = TokenDeRecuperacion.VIGENCIA.toMinutes();
        String asunto = "Restablecé tu contraseña de DentaFlow";
        String cuerpoTexto = """
                Hola,

                Recibimos un pedido para restablecer la contraseña de tu cuenta del panel de DentaFlow.
                Para elegir una contraseña nueva, abrí este enlace (vale por %d minutos y sirve una sola vez):
                %s

                Si no lo pediste, ignorá este mensaje: tu contraseña actual sigue funcionando.
                """.formatted(minutos, enlace);
        String cuerpoHtml = DisenoDeEmail.documento(asunto, "Elegí una contraseña nueva para tu cuenta del panel.",
                DisenoDeEmail.parrafo("Hola,")
                        + DisenoDeEmail.parrafo("Recibimos un pedido para restablecer la contraseña de tu cuenta del "
                                + "panel de DentaFlow.")
                        + DisenoDeEmail.boton(enlace, "Elegir una contraseña nueva")
                        + DisenoDeEmail.parrafo("El enlace vale por " + minutos + " minutos y sirve una sola vez.")
                        + DisenoDeEmail.parrafo("Si no lo pediste, ignorá este mensaje: tu contraseña actual sigue "
                                + "funcionando."));
        return new MensajeEmail(destinatario, asunto, cuerpoTexto, cuerpoHtml);
    }
}
