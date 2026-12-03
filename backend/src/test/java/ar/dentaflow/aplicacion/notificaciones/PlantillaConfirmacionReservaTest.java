package ar.dentaflow.aplicacion.notificaciones;

import static ar.dentaflow.aplicacion.notificaciones.DatosDeEmailDePrueba.BASE;
import static org.assertj.core.api.Assertions.assertThat;

import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import org.junit.jupiter.api.Test;

/** Spec notificaciones-email — "Email de confirmación de reserva" (design D4). */
class PlantillaConfirmacionReservaTest {

    private final PlantillaConfirmacionReserva plantilla = new PlantillaConfirmacionReserva();

    private MensajeEmail armar(String nombre) {
        return plantilla.armar(DatosDeEmailDePrueba.para(nombre));
    }

    @Test
    void muestraLaHoraDelConsultorioLaPrestacionElProfesionalYLosEnlaces() {
        MensajeEmail mensaje = armar("Carla");

        assertThat(mensaje.destinatario()).isEqualTo("paciente@example.com");
        assertThat(mensaje.asunto()).isEqualTo("Reservaste tu turno · DentaFlow");
        for (String cuerpo : new String[] {mensaje.textoPlano(), mensaje.html()}) {
            assertThat(cuerpo).contains("02/12/2026 10:00", "Limpieza", "Ana Pérez", "Carla", BASE + "confirmar",
                    BASE + "cancelar", BASE + "reprogramar");
        }
    }

    @Test
    void noIncluyeDniNiTelefono() {
        MensajeEmail mensaje = armar("Carla");

        String todo = mensaje.asunto() + mensaje.textoPlano() + mensaje.html();
        assertThat(todo).doesNotContain("30111222").doesNotContain("1155550000").doesNotContainIgnoringCase("dni");
    }

    @Test
    void escapaElContenidoEnLaVersionHtml() {
        MensajeEmail mensaje = armar("<b>Ana</b> & \"Cía\" 'x'");

        assertThat(mensaje.html()).contains("&lt;b&gt;Ana&lt;/b&gt; &amp; &quot;Cía&quot; &#39;x&#39;")
                .doesNotContain("<b>Ana</b>");
        assertThat(mensaje.textoPlano()).contains("<b>Ana</b>");
    }

    @Test
    void elToStringDelMensajeNoMuestraDestinatarioNiCuerpo() {
        String texto = armar("Carla").toString();

        assertThat(texto).doesNotContain("paciente@example.com").doesNotContain("Carla").doesNotContain("TOKEN43");
    }
}
