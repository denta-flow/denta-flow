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
        String html = """
                <!DOCTYPE html>
                <html lang="es">
                <body style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.5;">
                <p>Hola, %s:</p>
                <p>Te escribimos de nuevo porque tu turno en el consultorio sigue sin confirmar.</p>
                <ul>
                <li><strong>Fecha y hora:</strong> %s (hora de Argentina)</li>
                <li><strong>Prestación:</strong> %s</li>
                <li><strong>Profesional:</strong> %s</li>
                </ul>
                <p><a href="%s">Confirmá tu asistencia</a></p>
                <p>Si no podés venir, <a href="%s">cancelá el turno</a> para que otra persona lo pueda usar.</p>
                <p>Los enlaces son personales: no los compartas.</p>
                </body>
                </html>
                """.formatted(escapar(datos.nombrePaciente()), escapar(cuando), escapar(datos.prestacion()),
                escapar(datos.profesional()), escapar(enlaces.confirmar()), escapar(enlaces.cancelar()));
        return new MensajeEmail(datos.destinatario(), asunto, texto, html);
    }

    private static String escapar(String texto) {
        return PlantillaConfirmacionReserva.escapar(texto);
    }
}
