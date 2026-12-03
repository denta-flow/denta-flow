package ar.dentaflow.aplicacion.notificaciones;

import static ar.dentaflow.aplicacion.notificaciones.DatosDeEmailDePrueba.BASE;
import static org.assertj.core.api.Assertions.assertThat;

import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import ar.dentaflow.dominio.turnos.EstadoTurno;
import java.time.Instant;
import java.util.List;
import java.util.function.Supplier;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

/**
 * Spec correo-transaccional (C-30) — "Diseño común legible en clientes web" (design D3): todas las plantillas usan el
 * mismo documento HTML compatible con Gmail, sin scripts ni recursos externos.
 */
class DisenoDeEmailTest {

    private static final DatosDelEmail DATOS = DatosDeEmailDePrueba.para("Carla");
    private static final Instant ANTES = Instant.parse("2026-12-01T13:00:00Z");
    private static final String ENLACE_RECUPERACION = "https://turnos.example/restablecer-contrasena?token=REC43";
    private static final String ENLACE_OFERTA = "https://turnos.example/lista-espera/aceptar?token=OFE43";

    static List<Supplier<MensajeEmail>> plantillas() {
        return List.of(
                () -> new PlantillaConfirmacionReserva().armar(DATOS),
                () -> new PlantillaConfirmacionDeAsistencia().armar(DATOS),
                () -> new PlantillaReprogramacion().armar(DATOS, ANTES, EstadoTurno.PENDIENTE),
                () -> new PlantillaCancelacion().armar(DATOS),
                () -> new PlantillaRecordatorio().armar(DATOS),
                () -> new PlantillaReintentoConfirmacion().armar(DATOS),
                () -> new PlantillaRecuperacionDeContrasena().armar("personal@example.com", ENLACE_RECUPERACION),
                () -> new PlantillaOfertaListaEspera().armar(DATOS, ANTES, ENLACE_OFERTA));
    }

    @ParameterizedTest
    @MethodSource("plantillas")
    void cadaPlantillaEsUnDocumentoCompletoConElDisenoComun(Supplier<MensajeEmail> plantilla) {
        String html = plantilla.get().html();

        assertThat(html).startsWith("<!DOCTYPE html>")
                .contains("<html lang=\"es\">")
                .contains("<meta charset=\"utf-8\">")
                .contains("width:100%;max-width:600px")
                .contains(DisenoDeEmail.MARCA)
                .contains(DisenoDeEmail.PIE)
                .contains("</html>");
    }

    @ParameterizedTest
    @MethodSource("plantillas")
    void ningunaPlantillaUsaScriptsImagenesNiRecursosExternos(Supplier<MensajeEmail> plantilla) {
        String html = plantilla.get().html().toLowerCase();

        assertThat(html).doesNotContain("<script").doesNotContain("<img").doesNotContain("<link")
                .doesNotContain("<style").doesNotContain("@import").doesNotContain("javascript:");
    }

    @Test
    void elEnlaceDeRecuperacionEsUnBoton() {
        String html = new PlantillaRecuperacionDeContrasena().armar("personal@example.com", ENLACE_RECUPERACION).html();

        assertThat(html).contains(DisenoDeEmail.boton(ENLACE_RECUPERACION, "Elegir una contraseña nueva"));
    }

    @Test
    void laReservaTieneBotonesDeConfirmarReprogramarYCancelar() {
        String html = new PlantillaConfirmacionReserva().armar(DATOS).html();

        assertThat(html).contains(DisenoDeEmail.boton(BASE + "confirmar", "Confirmar turno"))
                .contains("href=\"" + BASE + "cancelar\"")
                .contains("href=\"" + BASE + "reprogramar\"");
    }

    @Test
    void laOfertaEscapaElNombreDentroDelDiseno() {
        String html = new PlantillaOfertaListaEspera().armar(DatosDeEmailDePrueba.para("<b>Ana</b>"), ANTES,
                ENLACE_OFERTA).html();

        assertThat(html).contains("&lt;b&gt;Ana&lt;/b&gt;").doesNotContain("<b>Ana</b>")
                .contains(DisenoDeEmail.boton(ENLACE_OFERTA, "Confirmar y tomar este turno"));
    }

    @Test
    void elBotonEscapaElEnlace() {
        assertThat(DisenoDeEmail.boton("https://x.example/?a=1&b=\"2\"", "Ir"))
                .contains("href=\"https://x.example/?a=1&amp;b=&quot;2&quot;\"");
    }

    @Test
    void elResumenOcultoVaEscapado() {
        assertThat(DisenoDeEmail.documento("Título", "<Resumen>", EtiquetaDeEmail.CUENTA, "<p>cuerpo</p>", ""))
                .contains("&lt;Resumen&gt;")
                .contains("<title>Título</title>");
    }
}
