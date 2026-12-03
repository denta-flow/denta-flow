package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.dominio.comun.ZonaHorariaConsultorio;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import org.springframework.stereotype.Component;

/**
 * Segundo aviso de un turno que sigue pendiente X horas después del recordatorio (C-22, spec "Contenido del segundo
 * aviso", design D5): dice que el turno sigue sin confirmar, con fecha y hora en la zona del consultorio,
 * prestación, profesional y los enlaces de confirmar y cancelar, en texto plano y en HTML escapado. Mismo criterio
 * que {@link PlantillaRecordatorio}: sin motor de plantillas, sin DNI ni teléfono.
 */
@Component
public class PlantillaReintentoConfirmacion {

    public MensajeEmail armar(DatosDelEmail datos) {
        String cuando = PlantillaConfirmacionReserva.FECHA_Y_HORA.format(ZonaHorariaConsultorio.aHoraLocal(datos.inicio()));
        EnlacesDelTurno enlaces = datos.enlaces();
        String asunto = "Tu turno del " + cuando + " sigue sin confirmar";
        String texto = """
                Hola, %s:

                Te escribimos de nuevo porque tu turno en el consultorio sigue sin confirmar.

                Fecha y hora: %s (hora de Argentina)
                Prestación: %s
                Profesional: %s

                Confirmá tu asistencia: %s
                Si no podés venir, cancelá el turno para que otra persona lo pueda usar: %s

                Los enlaces son personales: no los compartas.
                """.formatted(datos.nombrePaciente(), cuando, datos.prestacion(), datos.profesional(),
                enlaces.confirmar(), enlaces.cancelar());
        String html = DisenoDeEmail.documento(asunto, "Tu turno del " + cuando + " sigue sin confirmar.",
                DisenoDeEmail.parrafo("Hola, " + datos.nombrePaciente() + ":")
                        + DisenoDeEmail.parrafo("Te escribimos de nuevo porque tu turno en el consultorio sigue sin "
                                + "confirmar.")
                        + DisenoDeEmail.datos("Fecha y hora", cuando + " (hora de Argentina)",
                                "Prestación", datos.prestacion(), "Profesional", datos.profesional())
                        + DisenoDeEmail.boton(enlaces.confirmar(), "Confirmá tu asistencia")
                        + "<p style=\"margin:0 0 16px;\">Si no podés venir, "
                        + DisenoDeEmail.enlace(enlaces.cancelar(), "cancelá el turno")
                        + " para que otra persona lo pueda usar.</p>"
                        + DisenoDeEmail.parrafo("Los enlaces son personales: no los compartas."));
        return new MensajeEmail(datos.destinatario(), asunto, texto, html);
    }
}
