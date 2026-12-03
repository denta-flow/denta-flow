package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.aplicacion.turnos.PlazoDeGestionOnline;
import ar.dentaflow.dominio.comun.ZonaHorariaConsultorio;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.stream.Stream;

/**
 * Estructura común de los correos de un turno (C-30, design D11): saludo, ficha completa, acciones, información útil y
 * contacto, en texto plano y en HTML con {@link DisenoDeEmail}. Cada plantilla aporta su {@link Contenido}.
 */
final class CorreoDeTurno {

    static final String ENLACES_PERSONALES = "Los enlaces son personales: no los compartas.";

    private static final Locale ES_AR = Locale.forLanguageTag("es-AR");
    private static final DateTimeFormatter FECHA_Y_HORA = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm", ES_AR);
    private static final DateTimeFormatter CON_DIA = DateTimeFormatter.ofPattern("EEEE dd/MM/yyyy HH:mm", ES_AR);

    /** Un botón del correo. El primero es el principal. */
    record Accion(String texto, String enlace) {
    }

    record Dato(String etiqueta, String valor) {
    }

    /**
     * Lo propio de cada correo.
     *
     * @param resumen   texto que muestra la bandeja de entrada
     * @param estado    estado del turno para la ficha
     * @param extras    filas de la ficha que siguen a la fecha (p. ej. el horario anterior)
     * @param conVisita si corresponde explicar cómo prepararse para la visita y hasta cuándo se gestiona online
     * @param cierre    párrafo final
     */
    record Contenido(String asunto, String resumen, EtiquetaDeEmail etiqueta, String mensaje, String estado,
            List<Dato> extras, List<Accion> acciones, boolean conVisita, String cierre) {
    }

    private CorreoDeTurno() {
    }

    /** P. ej. "02/12/2026 10:00", para asuntos y resúmenes. */
    static String cuando(Instant instante) {
        return FECHA_Y_HORA.format(ZonaHorariaConsultorio.aHoraLocal(instante));
    }

    /** P. ej. "miércoles 02/12/2026 10:00 (hora de Argentina)". */
    static String cuandoCompleto(Instant instante) {
        return CON_DIA.format(ZonaHorariaConsultorio.aHoraLocal(instante)) + " (hora de Argentina)";
    }

    static MensajeEmail armar(DatosDelEmail datos, Contenido contenido) {
        List<Dato> ficha = ficha(datos, contenido);
        List<String> util = informacionUtil(datos.consultorio(), contenido.conVisita());
        return new MensajeEmail(datos.destinatario(), contenido.asunto(), texto(datos, contenido, ficha, util),
                html(datos, contenido, ficha, util));
    }

    private static List<Dato> ficha(DatosDelEmail datos, Contenido contenido) {
        List<Dato> ficha = new ArrayList<>();
        ficha.add(new Dato("Paciente", datos.nombrePaciente()));
        ficha.add(new Dato("Prestación", datos.prestacion()));
        ficha.add(new Dato("Duración estimada", datos.duracionMinutos() + " minutos"));
        ficha.add(new Dato("Profesional", datos.profesional()));
        ficha.add(new Dato("Fecha y hora", cuandoCompleto(datos.inicio())));
        ficha.addAll(contenido.extras());
        ficha.add(new Dato("Estado", contenido.estado()));
        return ficha;
    }

    private static List<String> informacionUtil(DatosDelConsultorio consultorio, boolean conVisita) {
        List<String> util = new ArrayList<>();
        if (!consultorio.horarios().isEmpty()) {
            util.add("Horario de atención del consultorio: " + consultorio.horarios() + ".");
        }
        if (conVisita) {
            util.add("Te recomendamos llegar 10 minutos antes de tu turno.");
            util.add("Podés reprogramar o cancelar online " + PlazoDeGestionOnline.describir(
                    consultorio.anticipacionMinima()) + ". Después de ese plazo, comunicate con el consultorio.");
        }
        return util;
    }

    private static String texto(DatosDelEmail datos, Contenido contenido, List<Dato> ficha, List<String> util) {
        StringBuilder texto = new StringBuilder()
                .append(DisenoDeEmail.MARCA).append(" · ").append(contenido.etiqueta().texto()).append("\n\n")
                .append("Hola, ").append(datos.nombrePaciente()).append(":\n\n")
                .append(contenido.mensaje()).append("\n\n");
        ficha.forEach(dato -> texto.append(dato.etiqueta()).append(": ").append(dato.valor()).append('\n'));
        texto.append('\n');
        contenido.acciones().forEach(accion ->
                texto.append(accion.texto()).append(": ").append(accion.enlace()).append('\n'));
        if (!util.isEmpty()) {
            texto.append('\n').append(tituloUtil(contenido)).append('\n');
            util.forEach(linea -> texto.append("- ").append(linea).append('\n'));
        }
        texto.append('\n').append(contenido.cierre()).append("\n\n")
                .append("Contacto del consultorio: ").append(datos.consultorio().contacto()).append('\n');
        datos.consultorio().whatsapp().ifPresent(enlace -> texto.append("WhatsApp: ").append(enlace).append('\n'));
        return texto.append('\n').append(DisenoDeEmail.PIE).append('\n').toString();
    }

    private static String html(DatosDelEmail datos, Contenido contenido, List<Dato> ficha, List<String> util) {
        StringBuilder cuerpo = new StringBuilder()
                .append(DisenoDeEmail.parrafo("Hola, " + datos.nombrePaciente() + ":"))
                .append(DisenoDeEmail.parrafo(contenido.mensaje()))
                .append(DisenoDeEmail.datos(ficha.stream()
                        .flatMap(dato -> Stream.of(dato.etiqueta(), dato.valor())).toArray(String[]::new)));
        for (int i = 0; i < contenido.acciones().size(); i++) {
            Accion accion = contenido.acciones().get(i);
            cuerpo.append(i == 0 ? DisenoDeEmail.boton(accion.enlace(), accion.texto())
                    : DisenoDeEmail.botonSecundario(accion.enlace(), accion.texto()));
        }
        if (!util.isEmpty()) {
            cuerpo.append(DisenoDeEmail.lista(tituloUtil(contenido), util));
        }
        cuerpo.append(DisenoDeEmail.parrafo(contenido.cierre()));
        return DisenoDeEmail.documento(contenido.asunto(), contenido.resumen(), contenido.etiqueta(),
                cuerpo.toString(), contacto(datos.consultorio()));
    }

    private static String tituloUtil(Contenido contenido) {
        return contenido.conVisita() ? "Información útil para tu visita" : "Información útil";
    }

    private static String contacto(DatosDelConsultorio consultorio) {
        return "<strong>Contacto del consultorio:</strong> " + DisenoDeEmail.escapar(consultorio.contacto())
                + consultorio.whatsapp().map(enlace -> "<br>" + DisenoDeEmail.enlace(enlace, "Escribinos por WhatsApp"))
                        .orElse("");
    }
}
