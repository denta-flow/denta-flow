package ar.dentaflow.aplicacion.usuarios;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import org.springframework.stereotype.Component;

/**
 * Límite anti-abuso de los pedidos públicos de cuenta (C-29, design D5): {@value #PEDIDOS_MAXIMOS} pedidos por acción y
 * por dirección IP en una ventana fija de 10 minutos que empieza con el primero, como la reserva pública (C-16).
 * Cada acción (recuperar contraseña, solicitar acceso, verificar el email) tiene su propio contador. En memoria y por instancia; nunca
 * loguea la IP.
 */
@Component
public class LimitadorDePedidosDeCuenta {

    public static final int PEDIDOS_MAXIMOS = 5;
    public static final Duration VENTANA = Duration.ofMinutes(10);

    /** Acciones públicas de cuenta con contador propio. */
    public enum Accion {
        RECUPERAR_CONTRASENA,
        SOLICITAR_ACCESO,
        /** C-32 (design D6): frena la fuerza bruta sobre el endpoint público de verificación. */
        VERIFICAR_EMAIL
    }

    private record Ventana(Instant inicio, int pedidos) {

        Instant fin() {
            return inicio.plus(VENTANA);
        }
    }

    private final Clock reloj;
    private final Map<String, Ventana> ventanas = new ConcurrentHashMap<>();

    public LimitadorDePedidosDeCuenta(Clock reloj) {
        this.reloj = reloj;
    }

    /**
     * Cuenta un pedido de la acción desde el origen.
     *
     * @throws DemasiadosPedidosDeCuentaException si el origen ya hizo {@value #PEDIDOS_MAXIMOS} pedidos en la ventana
     */
    public void registrarPedido(Accion accion, String origen) {
        Instant ahora = reloj.instant();
        ventanas.entrySet().removeIf(entrada -> !ahora.isBefore(entrada.getValue().fin()));
        AtomicBoolean rechazado = new AtomicBoolean(false);
        Ventana ventana = ventanas.compute(accion.name() + '|' + origen, (clave, actual) -> {
            if (actual == null || !ahora.isBefore(actual.fin())) {
                return new Ventana(ahora, 1);
            }
            if (actual.pedidos() >= PEDIDOS_MAXIMOS) {
                rechazado.set(true);
                return actual;
            }
            return new Ventana(actual.inicio(), actual.pedidos() + 1);
        });
        if (rechazado.get()) {
            throw new DemasiadosPedidosDeCuentaException(Duration.between(ahora, ventana.fin()));
        }
    }
}
