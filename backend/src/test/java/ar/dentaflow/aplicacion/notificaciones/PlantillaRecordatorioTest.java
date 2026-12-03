package ar.dentaflow.aplicacion.notificaciones;

import static ar.dentaflow.aplicacion.notificaciones.DatosDeEmailDePrueba.BASE;
import static org.assertj.core.api.Assertions.assertThat;

import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import org.junit.jupiter.api.Test;

/** Spec recordatorios-turnos — "Contenido del recordatorio" (design D6), con el criterio de la plantilla de C-14. */
class PlantillaRecordatorioTest {

    private final PlantillaRecordatorio plantilla = new PlantillaRecordatorio();

    private MensajeEmail armar(String nombre) {
        return plantilla.armar(DatosDeEmailDePrueba.para(nombre));
    }

    @Test
    void muestraLaHoraDelConsultorioLaPrestacionElProfesionalYLosEnlacesDeConfirmarYCancelar() {
        MensajeEmail mensaje = armar("Carla");

        assertThat(mensaje.destinatario()).isEqualTo("paciente@example.com");
        assertThat(mensaje.asunto()).contains("Recordatorio").contains("02/12/2026 10:00");
        for (String cuerpo : new String[] {mensaje.textoPlano(), mensaje.html()}) {
            assertThat(cuerpo).contains("02/12/2026 10:00", "Limpieza", "Ana Pérez", "Carla", BASE + "confirmar",
                    BASE + "cancelar");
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
        MensajeEmail mensaje = armar("<b>Ana</b> & \"Cía\"");

        assertThat(mensaje.html()).contains("&lt;b&gt;Ana&lt;/b&gt; &amp; &quot;Cía&quot;").doesNotContain("<b>Ana</b>");
    }
}
