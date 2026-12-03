package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.dominio.comun.ZonaHorariaConsultorio;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import org.springframework.stereotype.Component;

/**
 * Email recordatorio de un turno pendiente (C-18, spec "Contenido del recordatorio", design D6): fecha y hora en la
 * zona del consultorio, prestación, profesional y los enlaces de confirmar y cancelar, en texto plano y en HTML
 * escapado. Mismo criterio que {@link PlantillaConfirmacionReserva}: sin motor de plantillas, sin DNI ni teléfono.
 */
@Component
public class PlantillaRecordatorio {

    public MensajeEmail armar(DatosDelEmail datos) {
        String cuando = PlantillaConfirmacionReserva.FECHA_Y_HORA.format(ZonaHorariaConsultorio.aHoraLocal(datos.inicio()));
        EnlacesDelTurno enlaces = datos.enlaces();
        String asunto = "Recordatorio: tu turno del " + cuando;
        String texto = """
                Hola, %s:

                Te recordamos tu turno en el consultorio.

                Fecha y hora: %s (hora de Argentina)
                Prestación: %s
                Profesional: %s

                Confirmá tu asistencia: %s
                Si no podés venir, cancelá el turno: %s

                Los enlaces son personales: no los compartas.
                """.formatted(datos.nombrePaciente(), cuando, datos.prestacion(), datos.profesional(),
                enlaces.confirmar(), enlaces.cancelar());
        String html = DisenoDeEmail.documento(asunto, "Te recordamos tu turno del " + cuando + ".",
                DisenoDeEmail.parrafo("Hola, " + datos.nombrePaciente() + ":")
                        + DisenoDeEmail.parrafo("Te recordamos tu turno en el consultorio.")
                        + DisenoDeEmail.datos("Fecha y hora", cuando + " (hora de Argentina)",
                                "Prestación", datos.prestacion(), "Profesional", datos.profesional())
                        + DisenoDeEmail.boton(enlaces.confirmar(), "Confirmá tu asistencia")
                        + "<p style=\"margin:0 0 16px;\">Si no podés venir, "
                        + DisenoDeEmail.enlace(enlaces.cancelar(), "cancelá el turno") + ".</p>"
                        + DisenoDeEmail.parrafo("Los enlaces son personales: no los compartas."));
        return new MensajeEmail(datos.destinatario(), asunto, texto, html);
    }
}
