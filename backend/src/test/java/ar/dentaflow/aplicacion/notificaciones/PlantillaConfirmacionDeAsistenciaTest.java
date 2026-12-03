package ar.dentaflow.aplicacion.notificaciones;

import static org.assertj.core.api.Assertions.assertThat;

import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;

/** Spec correo-transaccional (C-30) — "Comprobante al confirmar la asistencia": contenido del correo. */
class PlantillaConfirmacionDeAsistenciaTest {

    private static final String BASE = "https://turnos.example.com/turno/tok-1";

    private final PlantillaConfirmacionDeAsistencia plantilla = new PlantillaConfirmacionDeAsistencia();

    private MensajeEmail armar(String nombre, Duration anticipacion) {
        return plantilla.armar(new DatosDelEmail("ana@example.com", nombre, Instant.parse("2026-12-10T13:00:00Z"),
                "Limpieza", "Laura Ejemplo",
                new EnlacesDelTurno(BASE + "/confirmar", BASE + "/cancelar", BASE + "/reprogramar")), anticipacion);
    }

    @Test
    void informaElTurnoConfirmadoConSusDatosEnTextoYEnHtml() {
        MensajeEmail mensaje = armar("Ana", Duration.ofHours(24));

        assertThat(mensaje.destinatario()).isEqualTo("ana@example.com");
        assertThat(mensaje.asunto()).isEqualTo("Confirmación de asistencia · DentaFlow");
        assertThat(mensaje.textoPlano()).contains("Tu turno quedó confirmado", "10/12/2026 10:00 (hora de Argentina)",
                "Limpieza", "Laura Ejemplo");
        assertThat(mensaje.html()).startsWith("<!DOCTYPE html>").contains("lang=\"es\"", "confirmado",
                "10/12/2026 10:00 (hora de Argentina)", "Limpieza", "Laura Ejemplo");
    }

    @Test
    void ofreceReprogramarYCancelarPeroNoVolverAConfirmar() {
        MensajeEmail mensaje = armar("Ana", Duration.ofHours(24));

        assertThat(mensaje.textoPlano()).contains("Reprogramar turno: " + BASE + "/reprogramar",
                "Cancelar turno: " + BASE + "/cancelar").doesNotContain("/confirmar");
        assertThat(mensaje.html()).contains("href=\"" + BASE + "/reprogramar\"", ">Reprogramar turno</a>",
                "href=\"" + BASE + "/cancelar\"", ">Cancelar turno</a>").doesNotContain("/confirmar");
    }

    @Test
    void aclaraHastaCuandoSePuedeGestionarOnlineSegunElParametro() {
        String plazo = "Podés reprogramar o cancelar online hasta ";
        assertThat(armar("Ana", Duration.ofHours(24)).textoPlano()).contains(plazo + "24 horas antes del horario del turno");
        assertThat(armar("Ana", Duration.ofHours(36)).html()).contains(plazo + "36 horas antes del horario del turno");
        assertThat(armar("Ana", Duration.ofHours(1)).textoPlano()).contains(plazo + "1 hora antes del horario del turno");
        assertThat(armar("Ana", Duration.ZERO).textoPlano()).contains(plazo + "el horario del turno");
    }

    @Test
    void escapaLosDatosEnElHtml() {
        assertThat(armar("<b>Ana</b>", Duration.ofHours(24)).html()).contains("&lt;b&gt;Ana&lt;/b&gt;")
                .doesNotContain("<b>Ana</b>");
    }
}
