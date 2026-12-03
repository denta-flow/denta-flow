package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.dominio.notificaciones.EnviadorDeEmail;
import ar.dentaflow.dominio.notificaciones.FallaDeEnvio;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import ar.dentaflow.dominio.notificaciones.MotivoFallo;
import ar.dentaflow.dominio.notificaciones.PoliticaDeReintento;
import java.time.Duration;
import java.util.Optional;
import org.springframework.stereotype.Component;

/**
 * Entrega un correo con hasta {@value PoliticaDeReintento#INTENTOS_MAXIMOS} intentos según {@link PoliticaDeReintento}
 * (C-14 design D5; C-30 design D10). Corre en {@link EjecutorDeEmails}, fuera de toda transacción.
 */
@Component
public class EntregaConReintentos {

    private final EnviadorDeEmail enviador;
    private final PropiedadesEnvio propiedades;
    private final PoliticaDeReintento politica = new PoliticaDeReintento();

    public EntregaConReintentos(EnviadorDeEmail enviador, PropiedadesEnvio propiedades) {
        this.enviador = enviador;
        this.propiedades = propiedades;
    }

    /** Vacío si salió, o el motivo de la última falla. {@code alIntentar} corre antes de cada intento. */
    public Optional<MotivoFallo> entregar(MensajeEmail mensaje, Runnable alIntentar) {
        for (int intento = 1;; intento++) {
            alIntentar.run();
            MotivoFallo motivo = intentar(mensaje);
            if (motivo == null || !politica.debeReintentar(intento, motivo)) {
                return Optional.ofNullable(motivo);
            }
            esperarAntesDelIntento(intento + 1);
        }
    }

    /** Un intento de envío: {@code null} si salió, o el motivo de la falla. */
    private MotivoFallo intentar(MensajeEmail mensaje) {
        try {
            enviador.enviar(mensaje);
            return null;
        } catch (FallaDeEnvio falla) {
            return falla.motivo();
        } catch (RuntimeException e) {
            return MotivoFallo.DESCONOCIDO;
        }
    }

    private void esperarAntesDelIntento(int intento) {
        Duration espera = propiedades.esperaEntreIntentos().multipliedBy(1L << (intento - 2));
        if (espera.isZero()) {
            return;
        }
        try {
            Thread.sleep(espera.toMillis());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
