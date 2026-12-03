package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.aplicacion.notificaciones.CorreoDeTurno.Accion;
import ar.dentaflow.aplicacion.notificaciones.CorreoDeTurno.Contenido;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import java.util.List;
import org.springframework.stereotype.Component;

/** Correo al cancelar (C-30, design D10): datos del turno cancelado y el botón para reservar otro, sin el token. */
@Component
public class PlantillaCancelacion {

    public MensajeEmail armar(DatosDelEmail datos) {
        return CorreoDeTurno.armar(datos, new Contenido("Turno cancelado · DentaFlow",
                "Tu turno del " + CorreoDeTurno.cuando(datos.inicio()) + " fue cancelado.", EtiquetaDeEmail.CANCELADO,
                "Tu turno fue cancelado y el horario quedó liberado.", "Cancelado", List.of(),
                List.of(new Accion("Reservar un nuevo turno", datos.consultorio().reservar())), false,
                "Si no pediste esta cancelación, comunicate con el consultorio."));
    }
}
