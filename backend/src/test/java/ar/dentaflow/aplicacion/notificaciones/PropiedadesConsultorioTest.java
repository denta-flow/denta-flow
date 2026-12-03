package ar.dentaflow.aplicacion.notificaciones;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

/** Spec correo-transaccional (C-30): el pie ofrece WhatsApp solo si hay un número válido. */
class PropiedadesConsultorioTest {

    @ParameterizedTest
    @ValueSource(strings = {"5491155550000", "+54 9 11 5555-0000", "011 15 5555-0000", "541155550000"})
    void armaElEnlaceConElNumeroNormalizado(String numero) {
        assertThat(new PropiedadesConsultorio(numero).enlaceDeWhatsapp()).get().asString()
                .startsWith("https://wa.me/5491155550000?text=Hola");
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "  ", "abc", "123"})
    void sinNumeroValidoNoHayEnlace(String numero) {
        assertThat(new PropiedadesConsultorio(numero).enlaceDeWhatsapp()).isEmpty();
    }
}
