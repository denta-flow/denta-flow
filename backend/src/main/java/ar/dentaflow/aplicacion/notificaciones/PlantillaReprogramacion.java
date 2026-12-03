package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.aplicacion.notificaciones.CorreoDeTurno.Accion;
import ar.dentaflow.aplicacion.notificaciones.CorreoDeTurno.Contenido;
import ar.dentaflow.aplicacion.notificaciones.CorreoDeTurno.Dato;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import ar.dentaflow.dominio.turnos.EstadoTurno;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * Correo de cada reprogramación (C-30, design D10): horario nuevo y anterior. El turno conserva su estado, así que solo
 * ofrece confirmar si sigue pendiente.
 */
@Component
public class PlantillaReprogramacion {

    public MensajeEmail armar(DatosDelEmail datos, Instant inicioAnterior, EstadoTurno estado) {
        EnlacesDelTurno enlaces = datos.enlaces();
        boolean pendiente = estado == EstadoTurno.PENDIENTE;
        List<Accion> acciones = new ArrayList<>();
        if (pendiente) {
            acciones.add(new Accion("Confirmar turno", enlaces.confirmar()));
        }
        acciones.add(new Accion("Reprogramar nuevamente", enlaces.reprogramar()));
        acciones.add(new Accion("Cancelar turno", enlaces.cancelar()));
        return CorreoDeTurno.armar(datos, new Contenido("Turno reprogramado · DentaFlow",
                "Tu turno ahora es el " + CorreoDeTurno.cuando(datos.inicio()) + ".", EtiquetaDeEmail.REPROGRAMADO,
                "Tu turno tiene un nuevo horario: " + CorreoDeTurno.cuandoCompleto(datos.inicio()) + ".",
                (pendiente ? EtiquetaDeEmail.PENDIENTE : EtiquetaDeEmail.CONFIRMADO).texto(),
                List.of(new Dato("Horario anterior", CorreoDeTurno.cuandoCompleto(inicioAnterior))), acciones,
                true, CorreoDeTurno.ENLACES_PERSONALES));
    }
}
