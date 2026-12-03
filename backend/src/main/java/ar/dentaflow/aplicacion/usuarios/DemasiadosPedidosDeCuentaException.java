package ar.dentaflow.aplicacion.usuarios;

import java.time.Duration;

/** El origen superó el límite de pedidos públicos de cuenta (C-29, design D5). Se responde 429 con Retry-After. */
public class DemasiadosPedidosDeCuentaException extends RuntimeException {

    private final Duration reintentarEn;

    public DemasiadosPedidosDeCuentaException(Duration reintentarEn) {
        super("Hubo demasiados pedidos desde este origen. Probá de nuevo en unos minutos.");
        this.reintentarEn = reintentarEn.isNegative() ? Duration.ZERO : reintentarEn;
    }

    public Duration reintentarEn() {
        return reintentarEn;
    }
}
