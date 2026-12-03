package ar.dentaflow.aplicacion.notificaciones;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

/** Datos ficticios de un turno del miércoles 02/12/2026 10:00 (hora de Argentina) para probar las plantillas. */
final class DatosDeEmailDePrueba {

    static final String BASE = "https://turnos.example/turno/TOKEN43/";
    static final String RESERVAR = "https://turnos.example/reservar";
    static final String WHATSAPP = "https://wa.me/5492616660000?text=Hola";
    static final EnlacesDelTurno ENLACES =
            new EnlacesDelTurno(BASE + "confirmar", BASE + "cancelar", BASE + "reprogramar");

    private DatosDeEmailDePrueba() {
    }

    static DatosDelConsultorio consultorio(Duration anticipacion, Optional<String> whatsapp) {
        return new DatosDelConsultorio("lunes a viernes de 09:00 a 13:00", anticipacion, "Llamá al 0261 555-1234",
                whatsapp, RESERVAR);
    }

    static DatosDelEmail para(String nombre) {
        return para(nombre, consultorio(Duration.ofHours(24), Optional.of(WHATSAPP)));
    }

    static DatosDelEmail para(String nombre, DatosDelConsultorio consultorio) {
        return new DatosDelEmail("paciente@example.com", nombre, Instant.parse("2026-12-02T13:00:00Z"), 30, "Limpieza",
                "Ana Pérez", ENLACES, consultorio);
    }
}
