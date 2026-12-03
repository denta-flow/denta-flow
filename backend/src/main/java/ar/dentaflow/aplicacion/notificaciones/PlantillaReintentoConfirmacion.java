package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.aplicacion.notificaciones.CorreoDeTurno.Contenido;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import java.util.List;
import org.springframework.stereotype.Component;

/** Segundo aviso de un turno que sigue pendiente después del recordatorio (C-22, spec "Contenido del segundo aviso"). */
@Component
public class PlantillaReintentoConfirmacion {

    public MensajeEmail armar(DatosDelEmail datos) {
        String asunto = "Tu turno del " + CorreoDeTurno.cuando(datos.inicio()) + " sigue sin confirmar";
        return CorreoDeTurno.armar(datos, new Contenido(asunto, asunto + ".", EtiquetaDeEmail.PENDIENTE,
                "Te escribimos de nuevo porque tu turno en el consultorio sigue sin confirmar. Si no podés venir, "
                        + "cancelalo para que otra persona lo pueda usar.",
                EtiquetaDeEmail.PENDIENTE.texto(), List.of(),
                PlantillaConfirmacionReserva.accionesDePendiente(datos.enlaces()), true,
                CorreoDeTurno.ENLACES_PERSONALES));
    }
}
