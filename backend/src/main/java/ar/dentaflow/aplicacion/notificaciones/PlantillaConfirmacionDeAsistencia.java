package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.aplicacion.notificaciones.CorreoDeTurno.Accion;
import ar.dentaflow.aplicacion.notificaciones.CorreoDeTurno.Contenido;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import java.util.List;
import org.springframework.stereotype.Component;

/** Comprobante al confirmar la asistencia (C-30, design D8), con botones para reprogramar y cancelar. */
@Component
public class PlantillaConfirmacionDeAsistencia {

    public MensajeEmail armar(DatosDelEmail datos) {
        EnlacesDelTurno enlaces = datos.enlaces();
        return CorreoDeTurno.armar(datos, new Contenido("Confirmación de asistencia · DentaFlow",
                "Tu turno del " + CorreoDeTurno.cuando(datos.inicio()) + " quedó confirmado.",
                EtiquetaDeEmail.CONFIRMADO, "Tu turno quedó confirmado. ¡Te esperamos!",
                EtiquetaDeEmail.CONFIRMADO.texto(), List.of(),
                List.of(new Accion("Reprogramar turno", enlaces.reprogramar()),
                        new Accion("Cancelar turno", enlaces.cancelar())),
                true, CorreoDeTurno.ENLACES_PERSONALES));
    }
}
