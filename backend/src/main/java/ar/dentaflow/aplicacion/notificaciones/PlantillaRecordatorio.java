package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.aplicacion.notificaciones.CorreoDeTurno.Contenido;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import java.util.List;
import org.springframework.stereotype.Component;

/** Recordatorio de un turno pendiente (C-18, spec "Contenido del recordatorio"). */
@Component
public class PlantillaRecordatorio {

    public MensajeEmail armar(DatosDelEmail datos) {
        String cuando = CorreoDeTurno.cuando(datos.inicio());
        return CorreoDeTurno.armar(datos, new Contenido("Recordatorio: tu turno del " + cuando,
                "Te recordamos tu turno del " + cuando + ".", EtiquetaDeEmail.PENDIENTE,
                "Te recordamos tu turno en el consultorio. Confirmá tu asistencia.", EtiquetaDeEmail.PENDIENTE.texto(),
                List.of(), PlantillaConfirmacionReserva.accionesDePendiente(datos.enlaces()), true,
                CorreoDeTurno.ENLACES_PERSONALES));
    }
}
