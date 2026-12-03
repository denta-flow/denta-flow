package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.dominio.comun.ZonaHorariaConsultorio;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import java.time.Instant;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import org.springframework.stereotype.Component;

/**
 * Email de oferta de un turno liberado a quien está en la lista de espera (C-20/C-27): prestación, profesional,
 * horario y vencimiento en la zona del consultorio, con el enlace de aceptación. HTML escapado con el diseño común
 * (C-30, {@link DisenoDeEmail}).
 */
@Component
public class PlantillaOfertaListaEspera {

    private static final Locale ES_AR = Locale.forLanguageTag("es-AR");
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("EEEE d 'de' MMMM", ES_AR);
    private static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("HH:mm", ES_AR);

    public MensajeEmail armar(String destinatario, String nombrePaciente, String prestacion, String profesional,
            Instant inicioHueco, Instant ofrecidaHasta, String enlaceAceptacion) {
        ZonedDateTime inicioLocal = inicioHueco.atZone(ZonaHorariaConsultorio.ZONA);
        ZonedDateTime venceLocal = ofrecidaHasta.atZone(ZonaHorariaConsultorio.ZONA);
        String fecha = FECHA.format(inicioLocal);
        String hora = HORA.format(inicioLocal);
        String fechaVence = FECHA.format(venceLocal) + " a las " + HORA.format(venceLocal);

        String asunto = "Se liberó un turno de " + prestacion + " — DentaFlow";
        String cuerpoTexto = """
                Hola %s,

                Se liberó un turno compatible con tu búsqueda en la lista de espera:
                - Prestación: %s
                - Profesional: %s
                - Fecha y hora: %s a las %s hs (hora de Argentina)

                Si querés tomarlo, confirmalo acá antes del %s:
                %s

                El primer paciente en confirmar obtiene el turno.
                """.formatted(nombrePaciente, prestacion, profesional, fecha, hora, fechaVence, enlaceAceptacion);

        String cuerpoHtml = DisenoDeEmail.documento(asunto, "Se liberó un turno de " + prestacion + " el " + fecha
                + " a las " + hora + " hs.",
                DisenoDeEmail.parrafo("Hola " + nombrePaciente + ",")
                        + DisenoDeEmail.parrafo("Se liberó un turno compatible con tu búsqueda en la lista de espera:")
                        + DisenoDeEmail.datos("Prestación", prestacion, "Profesional", profesional,
                                "Fecha y hora", fecha + " a las " + hora + " hs (hora de Argentina)")
                        + DisenoDeEmail.boton(enlaceAceptacion, "Confirmar y tomar este turno")
                        + DisenoDeEmail.parrafo("Oferta vigente hasta el " + fechaVence
                                + ". El primer paciente en confirmar obtiene el turno."));

        return new MensajeEmail(destinatario, asunto, cuerpoTexto, cuerpoHtml);
    }
}
