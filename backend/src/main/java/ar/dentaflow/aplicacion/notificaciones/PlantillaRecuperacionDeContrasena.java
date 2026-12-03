package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import ar.dentaflow.dominio.usuarios.TokenDeRecuperacion;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * Email con el enlace para restablecer la contraseña (C-29, spec recuperacion-contrasena). No incluye el rol ni datos
 * del consultorio que no hagan falta; el HTML va escapado y usa el diseño común (C-30, {@link DisenoDeEmail}).
 */
@Component
public class PlantillaRecuperacionDeContrasena {

    private static final List<String> CONSEJOS = List.of(
            "Elegí una contraseña que no uses en otros sitios.",
            "Nadie del consultorio ni de DentaFlow te va a pedir la contraseña ni este enlace.",
            "Si no lo pediste, ignorá este mensaje: tu contraseña actual sigue funcionando.");

    public MensajeEmail armar(String destinatario, String enlace) {
        String vigencia = TokenDeRecuperacion.VIGENCIA.toMinutes() + " minutos";
        String asunto = "Restablecé tu contraseña de DentaFlow";
        String pedido = "Recibimos un pedido para restablecer la contraseña de tu cuenta del panel de DentaFlow.";
        String cuerpoTexto = """
                DentaFlow · %s

                Hola,

                %s
                Para elegir una contraseña nueva, abrí este enlace (vale por %s y sirve una sola vez):
                %s

                - %s

                %s
                """.formatted(EtiquetaDeEmail.CUENTA.texto(), pedido, vigencia, enlace, String.join("\n- ", CONSEJOS),
                DisenoDeEmail.PIE);
        String cuerpoHtml = DisenoDeEmail.documento(asunto, "Elegí una contraseña nueva para tu cuenta del panel.",
                EtiquetaDeEmail.CUENTA,
                DisenoDeEmail.parrafo("Hola,") + DisenoDeEmail.parrafo(pedido)
                        + DisenoDeEmail.datos("Vigencia del enlace", vigencia, "Usos", "Una sola vez")
                        + DisenoDeEmail.boton(enlace, "Elegir una contraseña nueva")
                        + DisenoDeEmail.lista("Cuidá tu cuenta", CONSEJOS), "");
        return new MensajeEmail(destinatario, asunto, cuerpoTexto, cuerpoHtml);
    }
}
