package ar.dentaflow.infraestructura.persistencia.turnos;

import org.junit.jupiter.api.Tag;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

/** {@link TurnosAfectadosPorBloqueoBase} contra MySQL 8 real (perfil {@code it-mysql}); cada caso se revierte (el {@code @Transactional} está en la base). */
@Tag("mysql")
@SpringBootTest
@ActiveProfiles("it-mysql")
class TurnosAfectadosPorBloqueoMySqlTest extends TurnosAfectadosPorBloqueoBase {
}
