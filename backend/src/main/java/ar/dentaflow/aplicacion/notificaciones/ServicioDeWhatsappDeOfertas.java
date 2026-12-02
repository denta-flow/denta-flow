package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.dominio.comun.ConflictoException;
import ar.dentaflow.dominio.comun.RecursoNoEncontradoException;
import ar.dentaflow.dominio.comun.ZonaHorariaConsultorio;
import ar.dentaflow.dominio.listaespera.EstadoListaEspera;
import ar.dentaflow.dominio.listaespera.ListaEspera;
import ar.dentaflow.dominio.listaespera.ListaEsperaRepositorio;
import ar.dentaflow.dominio.notificaciones.EnlaceWhatsapp;
import ar.dentaflow.dominio.notificaciones.TelefonoWhatsapp;
import ar.dentaflow.dominio.pacientes.Paciente;
import ar.dentaflow.dominio.pacientes.PacienteRepositorio;
import ar.dentaflow.dominio.recursos.PrestacionRepositorio;
import ar.dentaflow.dominio.recursos.ProfesionalRepositorio;
import java.time.Instant;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Aviso por WhatsApp de una oferta de lista de espera en curso (C-27, design D6; RN-NO-04). Arma un texto fijo con la
 * prestación, el horario ofrecido y el vencimiento en la zona del consultorio, y el enlace {@code wa.me}. Nunca incluye
 * el token ni el enlace de aceptación, que solo viajan por email. No envía nada: recepción abre el enlace.
 */
@Service
public class ServicioDeWhatsappDeOfertas {

    static final String SOLO_OFRECIDAS = "Solo se avisa por WhatsApp una oferta en curso";

    private static final Logger LOG = LoggerFactory.getLogger(ServicioDeWhatsappDeOfertas.class);
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("HH:mm");

    private final ListaEsperaRepositorio listaEspera;
    private final PacienteRepositorio pacientes;
    private final PrestacionRepositorio prestaciones;
    private final ProfesionalRepositorio profesionales;

    public ServicioDeWhatsappDeOfertas(ListaEsperaRepositorio listaEspera, PacienteRepositorio pacientes,
            PrestacionRepositorio prestaciones, ProfesionalRepositorio profesionales) {
        this.listaEspera = listaEspera;
        this.pacientes = pacientes;
        this.prestaciones = prestaciones;
        this.profesionales = profesionales;
    }

    @Transactional(readOnly = true)
    public MensajeWhatsapp prepararPara(long entradaId) {
        ListaEspera entrada = listaEspera.buscarPorId(entradaId)
                .orElseThrow(() -> new RecursoNoEncontradoException("La entrada de lista de espera no existe"));
        if (entrada.getEstado() != EstadoListaEspera.OFRECIDA || entrada.getInicioOfrecido() == null) {
            throw new ConflictoException(SOLO_OFRECIDAS);
        }
        Paciente paciente = pacientes.buscarPorId(entrada.getPacienteId())
                .orElseThrow(() -> new RecursoNoEncontradoException("El paciente de la entrada no existe"));
        String prestacion = prestaciones.buscarPorId(entrada.getPrestacionId())
                .map(p -> p.getNombre())
                .orElse("tu prestación");
        String conProfesional = entrada.getProfesionalOfrecidoId() == null ? ""
                : profesionales.buscarPorId(entrada.getProfesionalOfrecidoId())
                        .map(p -> " con " + NombresParaElPaciente.de(p))
                        .orElse("");

        StringBuilder mensaje = new StringBuilder()
                .append("Hola ").append(paciente.getNombre()).append(", te escribimos del consultorio. ")
                .append("Se liberó un turno de ").append(prestacion).append(conProfesional)
                .append(" el ").append(fecha(entrada.getInicioOfrecido()))
                .append(" a las ").append(hora(entrada.getInicioOfrecido())).append('.');
        if (entrada.getOfrecidaHasta() != null) {
            mensaje.append(" Te lo guardamos hasta el ").append(fecha(entrada.getOfrecidaHasta()))
                    .append(" a las ").append(hora(entrada.getOfrecidaHasta())).append('.');
        }
        mensaje.append(" Te enviamos un email con el enlace para aceptarlo; si no lo ves, revisá la carpeta de spam")
                .append(" o respondé este mensaje.");

        String texto = mensaje.toString();
        String enlace = TelefonoWhatsapp.normalizar(paciente.getTelefono())
                .map(telefono -> EnlaceWhatsapp.de(telefono, texto))
                .orElse(null);
        LOG.info("Mensaje de WhatsApp preparado para la oferta de lista de espera {} ({})", entrada.getId(),
                enlace != null ? "con enlace" : "sin teléfono utilizable");
        return new MensajeWhatsapp(texto, enlace);
    }

    private static String fecha(Instant instante) {
        return FECHA.format(local(instante));
    }

    private static String hora(Instant instante) {
        return HORA.format(local(instante));
    }

    private static ZonedDateTime local(Instant instante) {
        return instante.atZone(ZonaHorariaConsultorio.ZONA);
    }
}
