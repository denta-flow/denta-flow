package ar.dentaflow.aplicacion.notificaciones;

import static ar.dentaflow.aplicacion.notificaciones.DatosDeEmailDePrueba.BASE;
import static org.assertj.core.api.Assertions.assertThat;

import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import java.time.Duration;
import java.util.Optional;
import org.junit.jupiter.api.Test;

/** Spec correo-transaccional (C-30) — "Comprobante al confirmar la asistencia": contenido del correo. */
class PlantillaConfirmacionDeAsistenciaTest {

    private final PlantillaConfirmacionDeAsistencia plantilla = new PlantillaConfirmacionDeAsistencia();

    private MensajeEmail armar(String nombre, Duration anticipacion) {
        return plantilla.armar(DatosDeEmailDePrueba.para(nombre,
                DatosDeEmailDePrueba.consultorio(anticipacion, Optional.empty())));
    }

    @Test
    void informaElTurnoConfirmadoConSusDatosEnTextoYEnHtml() {
        MensajeEmail mensaje = armar("Ana", Duration.ofHours(24));

        assertThat(mensaje.destinatario()).isEqualTo("paciente@example.com");
        assertThat(mensaje.asunto()).isEqualTo("Confirmación de asistencia · DentaFlow");
        assertThat(mensaje.textoPlano()).contains("Tu turno quedó confirmado", "02/12/2026 10:00 (hora de Argentina)",
                "Limpieza", "Ana Pérez");
        assertThat(mensaje.html()).startsWith("<!DOCTYPE html>").contains("lang=\"es\"", "confirmado",
                "02/12/2026 10:00 (hora de Argentina)", "Limpieza", "Ana Pérez");
    }

    @Test
    void ofreceReprogramarYCancelarPeroNoVolverAConfirmar() {
        MensajeEmail mensaje = armar("Ana", Duration.ofHours(24));

        assertThat(mensaje.textoPlano()).contains("Reprogramar turno: " + BASE + "reprogramar",
                "Cancelar turno: " + BASE + "cancelar").doesNotContain("/confirmar");
        assertThat(mensaje.html()).contains("href=\"" + BASE + "reprogramar\"", ">Reprogramar turno</a>",
                "href=\"" + BASE + "cancelar\"", ">Cancelar turno</a>").doesNotContain("/confirmar");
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
