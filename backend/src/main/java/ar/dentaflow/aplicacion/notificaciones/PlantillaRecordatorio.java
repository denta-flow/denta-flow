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
        String html = """
                <!DOCTYPE html>
                <html lang="es">
                <body style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.5;">
                <p>Hola, %s:</p>
                <p>Te recordamos tu turno en el consultorio.</p>
                <ul>
                <li><strong>Fecha y hora:</strong> %s (hora de Argentina)</li>
                <li><strong>Prestación:</strong> %s</li>
                <li><strong>Profesional:</strong> %s</li>
                </ul>
                <p><a href="%s">Confirmá tu asistencia</a></p>
                <p>Si no podés venir, <a href="%s">cancelá el turno</a>.</p>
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
