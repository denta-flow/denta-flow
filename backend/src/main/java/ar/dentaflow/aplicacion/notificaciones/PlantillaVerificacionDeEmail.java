package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import ar.dentaflow.dominio.usuarios.Usuario;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * Email con el enlace para confirmar el email de un usuario del personal (C-32, spec verificacion-email-personal).
 * Versión HTML y de texto con el diseño común de C-30 ({@link DisenoDeEmail}); no incluye el rol ni la contraseña.
 */
@Component
public class PlantillaVerificacionDeEmail {

    private static final List<String> CONSEJOS = List.of(
            "Hasta que confirmes tu email no vas a poder ingresar al panel.",
            "Si el enlace venció, pedile al administrador del consultorio que te lo reenvíe.",
            "Si no esperabas este correo, ignoralo: nadie va a poder usar tu email sin confirmarlo.");

    public MensajeEmail armar(String destinatario, String enlace) {
        String vigencia = Usuario.VIGENCIA_VERIFICACION.toHours() + " horas";
        String asunto = "Verificá tu email en DentaFlow";
        String pedido = "Te dieron de alta en el panel de DentaFlow con este email. Antes de ingresar, confirmá que es tuyo.";
        String cuerpoTexto = """
                DentaFlow · %s

                Hola,

                %s
                Para verificarlo, abrí este enlace (vence en %s y sirve una sola vez):
                %s

                - %s

                %s
                """.formatted(EtiquetaDeEmail.CUENTA.texto(), pedido, vigencia, enlace, String.join("\n- ", CONSEJOS),
                DisenoDeEmail.PIE);
        String cuerpoHtml = DisenoDeEmail.documento(asunto, "Confirmá tu email para ingresar al panel.",
                EtiquetaDeEmail.CUENTA,
                DisenoDeEmail.parrafo("Hola,") + DisenoDeEmail.parrafo(pedido)
                        + DisenoDeEmail.datos("Vence en", vigencia, "Usos", "Una sola vez")
                        + DisenoDeEmail.boton(enlace, "Verificar mi email")
                        + DisenoDeEmail.lista("Tené en cuenta", CONSEJOS), "");
        return new MensajeEmail(destinatario, asunto, cuerpoTexto, cuerpoHtml);
    }
}
