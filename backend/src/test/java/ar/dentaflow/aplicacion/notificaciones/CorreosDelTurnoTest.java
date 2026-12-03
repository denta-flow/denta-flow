package ar.dentaflow.aplicacion.notificaciones;

import static ar.dentaflow.aplicacion.notificaciones.DatosDeEmailDePrueba.BASE;
import static org.assertj.core.api.Assertions.assertThat;

import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import ar.dentaflow.dominio.turnos.EstadoTurno;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

/** Spec correo-transaccional (C-30) — contenido común de los correos del turno, reprogramación y cancelación. */
class CorreosDelTurnoTest {

    private static final Instant ANTES = Instant.parse("2026-12-01T13:00:00Z");
    private static final DatosDelEmail DATOS = DatosDeEmailDePrueba.para("Carla");

    static List<MensajeEmail> correosConVisita() {
        return List.of(new PlantillaConfirmacionReserva().armar(DATOS),
                new PlantillaConfirmacionDeAsistencia().armar(DATOS),
                new PlantillaReprogramacion().armar(DATOS, ANTES, EstadoTurno.PENDIENTE),
                new PlantillaRecordatorio().armar(DATOS), new PlantillaReintentoConfirmacion().armar(DATOS),
                new PlantillaOfertaListaEspera().armar(DATOS, ANTES, "https://turnos.example/lista-espera/aceptar"));
    }

    @ParameterizedTest
    @MethodSource("correosConVisita")
    void traeLaFichaLaInformacionUtilYElContactoEnTextoYEnHtml(MensajeEmail mensaje) {
        for (String cuerpo : new String[] {mensaje.textoPlano(), mensaje.html()}) {
            assertThat(cuerpo).contains("Carla", "Limpieza", "30 minutos", "Ana Pérez",
                    "miércoles 02/12/2026 10:00 (hora de Argentina)", "Estado", "Información útil para tu visita",
                    "lunes a viernes de 09:00 a 13:00", "10 minutos antes", "hasta 24 horas antes",
                    "Llamá al 0261 555-1234", "https://wa.me/5492616660000", "Ley 25.326");
        }
    }

    @Test
    void sinWhatsappNiHorariosNoDejaLineasVacias() {
        MensajeEmail mensaje = new PlantillaConfirmacionReserva().armar(DatosDeEmailDePrueba.para("Carla",
                new DatosDelConsultorio("", Duration.ofHours(24), "Llamá al consultorio", Optional.empty(), "x")));

        assertThat(mensaje.textoPlano() + mensaje.html()).doesNotContain("WhatsApp", "Horario de atención");
    }

    @Test
    void laReprogramacionDeUnTurnoPendientePermiteConfirmar() {
        MensajeEmail mensaje = new PlantillaReprogramacion().armar(DATOS, ANTES, EstadoTurno.PENDIENTE);

        assertThat(mensaje.asunto()).isEqualTo("Turno reprogramado · DentaFlow");
        assertThat(mensaje.textoPlano()).contains("Horario anterior: martes 01/12/2026 10:00 (hora de Argentina)",
                "Estado: Pendiente de confirmación", "Confirmar turno: " + BASE + "confirmar",
                "Reprogramar nuevamente: " + BASE + "reprogramar", "Cancelar turno: " + BASE + "cancelar");
    }

    @Test
    void laReprogramacionDeUnTurnoConfirmadoNoPideConfirmarDeNuevo() {
        MensajeEmail mensaje = new PlantillaReprogramacion().armar(DATOS, ANTES, EstadoTurno.CONFIRMADO);

        assertThat(mensaje.textoPlano()).contains("Estado: Asistencia confirmada").doesNotContain("/confirmar");
        assertThat(mensaje.html()).doesNotContain("/confirmar");
    }

    @Test
    void laCancelacionOfreceReservarDeNuevoYNoLlevaElToken() {
        MensajeEmail mensaje = new PlantillaCancelacion().armar(DATOS);

        assertThat(mensaje.asunto()).isEqualTo("Turno cancelado · DentaFlow");
        assertThat(mensaje.html()).contains(DisenoDeEmail.boton(DatosDeEmailDePrueba.RESERVAR, "Reservar un nuevo turno"),
                "el horario quedó liberado", "02/12/2026 10:00");
        assertThat(mensaje.textoPlano() + mensaje.html()).doesNotContain("TOKEN43", "10 minutos antes");
    }
}
