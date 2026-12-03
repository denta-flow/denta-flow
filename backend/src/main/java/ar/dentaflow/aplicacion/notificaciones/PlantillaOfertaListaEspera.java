package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.aplicacion.notificaciones.CorreoDeTurno.Accion;
import ar.dentaflow.aplicacion.notificaciones.CorreoDeTurno.Contenido;
import ar.dentaflow.aplicacion.notificaciones.CorreoDeTurno.Dato;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Component;

/** Oferta de un turno liberado a quien está en la lista de espera (C-20/C-27), con su vencimiento. */
@Component
public class PlantillaOfertaListaEspera {

    public MensajeEmail armar(DatosDelEmail datos, Instant ofrecidaHasta, String enlaceAceptacion) {
        return CorreoDeTurno.armar(datos, new Contenido("Se liberó un turno de " + datos.prestacion() + " — DentaFlow",
                "Se liberó un turno de " + datos.prestacion() + " el " + CorreoDeTurno.cuando(datos.inicio()) + ".",
                EtiquetaDeEmail.DISPONIBLE, "Se liberó un turno compatible con tu búsqueda en la lista de espera.",
                "Disponible hasta que alguien lo tome",
                List.of(new Dato("Oferta vigente hasta", CorreoDeTurno.cuandoCompleto(ofrecidaHasta))),
                List.of(new Accion("Confirmar y tomar este turno", enlaceAceptacion)), true,
                "El primer paciente en confirmar obtiene el turno. El enlace es personal: no lo compartas."));
    }
}
