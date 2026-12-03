package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.dominio.comun.ZonaHorariaConsultorio;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import java.time.format.DateTimeFormatter;
import org.springframework.stereotype.Component;

/**
 * Email de confirmación de reserva (spec "Email de confirmación de reserva", design D4): fecha y hora en la zona
 * del consultorio, prestación, profesional y los tres enlaces, en texto plano y en HTML escapado. Sin motor de
 * plantillas. C-18 arma la de recordatorio con el mismo criterio. C-30: HTML con el diseño común ({@link DisenoDeEmail}).
 */
@Component
public class PlantillaConfirmacionReserva {

    static final DateTimeFormatter FECHA_Y_HORA = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    public MensajeEmail armar(DatosDelEmail datos) {
        String cuando = FECHA_Y_HORA.format(ZonaHorariaConsultorio.aHoraLocal(datos.inicio()));
        EnlacesDelTurno enlaces = datos.enlaces();
        String asunto = "Tu turno del " + cuando + ": confirmá tu asistencia";
        String texto = """
                Hola, %s:

                Reservaste un turno en el consultorio.

                Fecha y hora: %s (hora de Argentina)
                Prestación: %s
                Profesional: %s

                Confirmá tu asistencia: %s
                Cancelar el turno: %s
                Reprogramar el turno: %s

                Si no podés venir, cancelá o reprogramá con anticipación para liberar el horario.
                Los enlaces son personales: no los compartas.
                """.formatted(datos.nombrePaciente(), cuando, datos.prestacion(), datos.profesional(),
                enlaces.confirmar(), enlaces.cancelar(), enlaces.reprogramar());
        String html = DisenoDeEmail.documento(asunto, "Reservaste un turno para el " + cuando + ".",
                DisenoDeEmail.parrafo("Hola, " + datos.nombrePaciente() + ":")
                        + DisenoDeEmail.parrafo("Reservaste un turno en el consultorio.")
                        + DisenoDeEmail.datos("Fecha y hora", cuando + " (hora de Argentina)",
                                "Prestación", datos.prestacion(), "Profesional", datos.profesional())
                        + DisenoDeEmail.boton(enlaces.confirmar(), "Confirmá tu asistencia")
                        + "<p style=\"margin:0 0 16px;\">" + DisenoDeEmail.enlace(enlaces.cancelar(), "Cancelar el turno")
                        + " · " + DisenoDeEmail.enlace(enlaces.reprogramar(), "Reprogramar el turno") + "</p>"
                        + DisenoDeEmail.parrafo("Si no podés venir, cancelá o reprogramá con anticipación para liberar "
                                + "el horario.")
                        + DisenoDeEmail.parrafo("Los enlaces son personales: no los compartas."));
        return new MensajeEmail(datos.destinatario(), asunto, texto, html);
    }

    /** Escapa texto para HTML (se mantiene por compatibilidad; ver {@link DisenoDeEmail#escapar}). */
    static String escapar(String texto) {
        return DisenoDeEmail.escapar(texto);
    }
}
