package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.aplicacion.turnos.PlazoDeGestionOnline;
import ar.dentaflow.dominio.comun.ZonaHorariaConsultorio;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import java.time.Duration;
import org.springframework.stereotype.Component;

/**
 * Comprobante que recibe el paciente al confirmar su asistencia (C-30, design D8): datos del turno, enlaces para
 * reprogramar y cancelar, y hasta cuándo puede usarlos. Mismo diseño y criterio que {@link PlantillaConfirmacionReserva}.
 */
@Component
public class PlantillaConfirmacionDeAsistencia {

    static final String ASUNTO = "Confirmación de asistencia · DentaFlow";

    public MensajeEmail armar(DatosDelEmail datos, Duration anticipacionMinima) {
        String cuando = PlantillaConfirmacionReserva.FECHA_Y_HORA.format(ZonaHorariaConsultorio.aHoraLocal(datos.inicio()));
        EnlacesDelTurno enlaces = datos.enlaces();
        String plazo = "Podés reprogramar o cancelar online " + PlazoDeGestionOnline.describir(anticipacionMinima)
                + ". Después de ese plazo, comunicate con el consultorio.";
        String texto = """
                Hola, %s:

                Tu turno quedó confirmado. ¡Te esperamos!

                Fecha y hora: %s (hora de Argentina)
                Prestación: %s
                Profesional: %s

                Reprogramar turno: %s
                Cancelar turno: %s

                %s
                Los enlaces son personales: no los compartas.
                """.formatted(datos.nombrePaciente(), cuando, datos.prestacion(), datos.profesional(),
                enlaces.reprogramar(), enlaces.cancelar(), plazo);
        String html = DisenoDeEmail.documento(ASUNTO, "Tu turno del " + cuando + " quedó confirmado.",
                DisenoDeEmail.parrafo("Hola, " + datos.nombrePaciente() + ":")
                        + DisenoDeEmail.parrafo("Tu turno quedó confirmado. ¡Te esperamos!")
                        + DisenoDeEmail.datos("Fecha y hora", cuando + " (hora de Argentina)",
                                "Prestación", datos.prestacion(), "Profesional", datos.profesional())
                        + DisenoDeEmail.boton(enlaces.reprogramar(), "Reprogramar turno")
                        + "<p style=\"margin:0 0 16px;\">" + DisenoDeEmail.enlace(enlaces.cancelar(), "Cancelar turno")
                        + "</p>"
                        + DisenoDeEmail.parrafo(plazo)
                        + DisenoDeEmail.parrafo("Los enlaces son personales: no los compartas."));
        return new MensajeEmail(datos.destinatario(), ASUNTO, texto, html);
    }
}
