package ar.dentaflow.aplicacion.notificaciones;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import ar.dentaflow.dominio.listaespera.EstadoListaEspera;
import ar.dentaflow.dominio.listaespera.ListaEspera;
import ar.dentaflow.dominio.listaespera.ListaEsperaRepositorio;
import ar.dentaflow.dominio.pacientes.Paciente;
import ar.dentaflow.dominio.pacientes.PacienteRepositorio;
import ar.dentaflow.dominio.recursos.Prestacion;
import ar.dentaflow.dominio.recursos.PrestacionRepositorio;
import ar.dentaflow.dominio.recursos.ProfesionalRepositorio;
import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.Test;

/**
 * Spec mensajes-whatsapp (C-30) — "Textos de WhatsApp sin secretos ni datos clínicos": el aviso de una oferta nunca
 * lleva el token ni el enlace de aceptación, y el número sale normalizado para {@code wa.me}.
 */
class ServicioDeWhatsappDeOfertasTest {

    private static final String TOKEN = "TOKEN-OFERTA-43";

    private final ListaEsperaRepositorio listaEspera = mock(ListaEsperaRepositorio.class);
    private final PacienteRepositorio pacientes = mock(PacienteRepositorio.class);
    private final PrestacionRepositorio prestaciones = mock(PrestacionRepositorio.class);
    private final ServicioDeWhatsappDeOfertas servicio = new ServicioDeWhatsappDeOfertas(listaEspera, pacientes,
            prestaciones, mock(ProfesionalRepositorio.class));

    @Test
    void elTextoNoLlevaElTokenNiElEnlaceDeAceptacionYAvisaQueLlegoPorEmail() {
        prepararOferta("011 15 5555-0000");

        MensajeWhatsapp mensaje = servicio.prepararPara(7L);

        assertThat(mensaje.mensaje()).doesNotContain(TOKEN).doesNotContain("/lista-espera/aceptar").doesNotContain("http")
                .contains("Hola Carla").contains("Limpieza").contains("email");
        assertThat(mensaje.enlace()).startsWith("https://wa.me/5491155550000?text=").doesNotContain(TOKEN);
    }

    @Test
    void sinTelefonoUtilizableNoHayEnlace() {
        prepararOferta("no tengo");

        assertThat(servicio.prepararPara(7L).enlace()).isNull();
    }

    private void prepararOferta(String telefono) {
        ListaEspera entrada = mock(ListaEspera.class);
        when(entrada.getId()).thenReturn(7L);
        when(entrada.getEstado()).thenReturn(EstadoListaEspera.OFRECIDA);
        when(entrada.getPacienteId()).thenReturn(3L);
        when(entrada.getPrestacionId()).thenReturn(5L);
        when(entrada.getInicioOfrecido()).thenReturn(Instant.parse("2026-12-10T13:00:00Z"));
        when(entrada.getOfrecidaHasta()).thenReturn(Instant.parse("2026-12-09T13:00:00Z"));
        when(entrada.getTokenAceptacion()).thenReturn(TOKEN);
        when(listaEspera.buscarPorId(7L)).thenReturn(Optional.of(entrada));
        Paciente paciente = mock(Paciente.class);
        when(paciente.getNombre()).thenReturn("Carla");
        when(paciente.getTelefono()).thenReturn(telefono);
        when(pacientes.buscarPorId(3L)).thenReturn(Optional.of(paciente));
        Prestacion prestacion = mock(Prestacion.class);
        when(prestacion.getNombre()).thenReturn("Limpieza");
        when(prestaciones.buscarPorId(5L)).thenReturn(Optional.of(prestacion));
    }
}
