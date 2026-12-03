package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.aplicacion.notificaciones.CorreoDeTurno.Accion;
import ar.dentaflow.aplicacion.notificaciones.CorreoDeTurno.Contenido;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import java.util.List;
import org.springframework.stereotype.Component;

/** Correo al reservar (C-14, C-30): el turno queda pendiente, con botones para confirmar, reprogramar y cancelar. */
@Component
public class PlantillaConfirmacionReserva {

    public MensajeEmail armar(DatosDelEmail datos) {
        return CorreoDeTurno.armar(datos, new Contenido("Reservaste tu turno · DentaFlow",
                "Reservaste un turno para el " + CorreoDeTurno.cuando(datos.inicio()) + ". Confirmá tu asistencia.",
                EtiquetaDeEmail.PENDIENTE, "Reservaste un turno en el consultorio. Confirmá tu asistencia.",
                EtiquetaDeEmail.PENDIENTE.texto(), List.of(), accionesDePendiente(datos.enlaces()), true,
                CorreoDeTurno.ENLACES_PERSONALES));
    }

    /** Los tres botones de un turno pendiente; también los usan el recordatorio y el segundo aviso. */
    static List<Accion> accionesDePendiente(EnlacesDelTurno enlaces) {
        return List.of(new Accion("Confirmar turno", enlaces.confirmar()),
                new Accion("Reprogramar turno", enlaces.reprogramar()),
                new Accion("Cancelar turno", enlaces.cancelar()));
    }
}
