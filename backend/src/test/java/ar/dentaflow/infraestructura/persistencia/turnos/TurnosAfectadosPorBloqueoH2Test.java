package ar.dentaflow.infraestructura.persistencia.turnos;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

/** {@link TurnosAfectadosPorBloqueoBase} sobre H2 {@code MODE=MySQL} (perfil {@code test}). */
@SpringBootTest
@ActiveProfiles("test")
class TurnosAfectadosPorBloqueoH2Test extends TurnosAfectadosPorBloqueoBase {
}
