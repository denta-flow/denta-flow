package ar.dentaflow.infraestructura.seed;

import static org.assertj.core.api.Assertions.assertThat;

import ar.dentaflow.aplicacion.usuarios.ServicioDeUsuarios;
import ar.dentaflow.dominio.usuarios.Rol;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;

/**
 * Spec seed-demo (C-26, design D7): limpieza de residuos de las pruebas MySQL, escenario de pacientes, turnos y lista
 * de espera, e idempotencia. Usa su propia base en memoria porque los {@code ApplicationRunner} corren (y confirman)
 * al arrancar el contexto; las pruebas van en orden porque comparten esa base.
 */
@SpringBootTest
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "app.seed.demo=true",
        "spring.datasource.url=jdbc:h2:mem:seed_escenario;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1"})
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class SeedEscenarioDemoTest {

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private LimpiezaDeResiduosDePrueba limpieza;

    @Autowired
    private SeedRecursosDemo recursos;

    @Autowired
    private SeedEscenarioDemo escenario;

    @Autowired
    private ServicioDeUsuarios usuarios;

    @Autowired
    private SeedHistoriaClinicaDemo historiaClinica;

    private int contar(String sql, Object... args) {
        return jdbc.queryForObject(sql, Integer.class, args);
    }

    @Test
    @Order(1)
    void alArrancarQuedanOchoPacientesConTurnosEnLosTresEstados() {
        assertThat(contar("SELECT COUNT(*) FROM paciente WHERE dni LIKE '30000%'")).isEqualTo(8);
        assertThat(contar("SELECT COUNT(*) FROM paciente WHERE email NOT LIKE '%@example.com'")).isZero();
        List<String> estados = jdbc.queryForList("SELECT DISTINCT estado FROM turno", String.class);
        assertThat(estados).contains("asistio", "confirmado", "pendiente");
        assertThat(contar("SELECT COUNT(*) FROM turno")).isGreaterThanOrEqualTo(8);
        assertThat(contar("SELECT COUNT(DISTINCT paciente_id) FROM turno")).isEqualTo(8);
    }

    @Test
    @Order(2)
    void losPacientesAtendidosTienenHistoriaClinicaDelProfesionalQueLosAtendio() {
        // C-28 (spec seed-demo "Historia clínica de demostración"): Lucía, Tomás y Valentina se atendieron el día hábil
        // anterior; Valentina, con dos profesionales.
        assertThat(contar("SELECT COUNT(*) FROM fichas_clinicas")).isGreaterThanOrEqualTo(3);
        assertThat(contar("SELECT COUNT(*) FROM evoluciones_clinicas")).isGreaterThanOrEqualTo(4);
        assertThat(contar("SELECT COUNT(*) FROM fichas_clinicas WHERE alergias IS NOT NULL")).isGreaterThanOrEqualTo(1);
        assertThat(contar("SELECT COUNT(*) FROM evoluciones_clinicas e WHERE NOT EXISTS (SELECT 1 FROM turno t "
                + "WHERE t.paciente_id = e.paciente_id AND t.profesional_id = e.profesional_id "
                + "AND t.estado = 'asistio')")).isZero();
        assertThat(contar("SELECT COUNT(*) FROM evoluciones_clinicas e JOIN profesional p ON p.id = e.profesional_id "
                + "WHERE p.email = 'laura.mendez@example.com'")).isGreaterThanOrEqualTo(2);
    }

    @Test
    @Order(2)
    void losTurnosSeCrearonPorElServicioYQuedaronAuditados() {
        assertThat(contar("SELECT COUNT(*) FROM turno t WHERE NOT EXISTS (SELECT 1 FROM turno_historial h "
                + "WHERE h.turno_id = t.id AND h.accion = 'creacion')")).isZero();
        assertThat(contar("SELECT COUNT(*) FROM turno a JOIN turno b ON a.id < b.id "
                + "AND a.profesional_id = b.profesional_id AND a.inicio < b.fin AND b.inicio < a.fin")).isZero();
        assertThat(contar("SELECT COUNT(*) FROM turno a JOIN turno b ON a.id < b.id "
                + "AND a.sillon_id = b.sillon_id AND a.inicio < b.fin AND b.inicio < a.fin")).isZero();
    }

    @Test
    @Order(3)
    void conUnAdministradorAgregaDosEntradasActivasEnLaListaDeEsperaSinDuplicar() throws Exception {
        usuarios.crear("admin-seed@example.com", "contrasena-valida", Rol.ADMINISTRADOR, null);
        int turnos = contar("SELECT COUNT(*) FROM turno");

        escenario.run(null);
        escenario.run(null);

        assertThat(contar("SELECT COUNT(*) FROM lista_espera WHERE estado = 'activa'")).isEqualTo(2);
        assertThat(contar("SELECT COUNT(*) FROM turno")).isEqualTo(turnos);
        assertThat(contar("SELECT COUNT(*) FROM paciente")).isEqualTo(8);
    }

    @Test
    @Order(4)
    void limpiaLosResiduosDeLasPruebasMySqlSinTocarLosDatosDelConsultorio() throws Exception {
        int prestaciones = contar("SELECT COUNT(*) FROM prestacion");
        int turnos = contar("SELECT COUNT(*) FROM turno");
        sembrarResiduos();

        limpieza.run(null);

        assertThat(contar("SELECT COUNT(*) FROM prestacion WHERE nombre LIKE 'Limpieza MySQL %' "
                + "OR nombre LIKE 'Prestacion-%'")).isZero();
        assertThat(contar("SELECT COUNT(*) FROM sillon WHERE nombre LIKE 'Sillon MySQL %'")).isZero();
        assertThat(contar("SELECT COUNT(*) FROM usuario WHERE email LIKE 'mysql-le-%'")).isZero();
        assertThat(contar("SELECT COUNT(*) FROM profesional WHERE email LIKE 'maria-my-%'")).isZero();
        assertThat(contar("SELECT COUNT(*) FROM paciente WHERE email LIKE '%-my-%'")).isZero();
        assertThat(contar("SELECT COUNT(*) FROM prestacion")).isEqualTo(prestaciones);
        assertThat(contar("SELECT COUNT(*) FROM turno")).isEqualTo(turnos);
        assertThat(contar("SELECT COUNT(*) FROM paciente WHERE dni LIKE '30000%'")).isEqualTo(8);
    }

    @Test
    @Order(5)
    void unResiduoQueSigueReferenciadoSeDesactivaEnVezDeFrenarElArranque() throws Exception {
        sembrarResiduosVinculados();

        limpieza.run(null);

        // El usuario del profesional de prueba se borra aunque su email no siga los patrones.
        assertThat(contar("SELECT COUNT(*) FROM usuario WHERE email = 'medico-a1b2c3@example.com'")).isZero();
        assertThat(contar("SELECT COUNT(*) FROM profesional WHERE email = 'maria-my-d4e5f6@example.com'")).isZero();
        // El que firmó un parámetro no se puede borrar: queda inactivo, igual que su profesional.
        assertThat(contar("SELECT COUNT(*) FROM usuario WHERE email = 'otro-a1b2c3@example.com' AND activo = FALSE"))
                .isEqualTo(1);
        assertThat(contar("SELECT COUNT(*) FROM profesional WHERE email = 'prof-0123456789ab@example.com' "
                + "AND activo = FALSE")).isEqualTo(1);
        assertThat(contar("SELECT COUNT(*) FROM profesional WHERE activo")).isEqualTo(3);
    }

    @Test
    @Order(6)
    void reconoceTodasLasFirmasDeLasPruebasMySqlYDejaActivoSoloElCatalogoDeDemostracion() throws Exception {
        sembrarOtrasFirmasDePrueba();
        jdbc.update("INSERT INTO sillon (nombre) VALUES ('Sillón prestado')");

        limpieza.run(null);
        recursos.run(null);

        assertThat(contar("SELECT COUNT(*) FROM profesional WHERE email LIKE 'prof-hora-%' "
                + "OR email LIKE '%-simultaneo-%' OR matricula LIKE 'MMY-%'")).isZero();
        assertThat(contar("SELECT COUNT(*) FROM usuario WHERE email LIKE 'simultaneo-%' OR email LIKE 'mysql-%'"))
                .isZero();
        assertThat(contar("SELECT COUNT(*) FROM profesional WHERE activo")).isEqualTo(3);
        assertThat(contar("SELECT COUNT(*) FROM profesional WHERE activo AND email IN ('laura.mendez@example.com', "
                + "'martin.pereyra@example.com', 'sofia.quiroga@example.com')")).isEqualTo(3);
        assertThat(contar("SELECT COUNT(*) FROM sillon WHERE activo")).isEqualTo(2);
        assertThat(contar("SELECT COUNT(*) FROM sillon WHERE nombre = 'Sillón prestado' AND activo = FALSE"))
                .isEqualTo(1);
        assertThat(contar("SELECT COUNT(*) FROM prestacion WHERE activa")).isEqualTo(6);
        assertThat(contar("SELECT COUNT(*) FROM profesional WHERE nombre = 'Maria' AND apellido = 'Lopez'")).isZero();
        assertThat(contar("SELECT COUNT(*) FROM paciente WHERE email LIKE 'paciente%@example.com' "
                + "OR email LIKE 'ana-%@example.com' OR email LIKE '%simultaneo%@example.com'")).isZero();
        assertThat(contar("SELECT COUNT(*) FROM paciente")).isEqualTo(8);
    }

    @Test
    @Order(7)
    void volverACorrerTodoNoDuplicaNada() throws Exception {
        int turnos = contar("SELECT COUNT(*) FROM turno");
        int fichas = contar("SELECT COUNT(*) FROM fichas_clinicas");
        int evoluciones = contar("SELECT COUNT(*) FROM evoluciones_clinicas");

        limpieza.run(null);
        recursos.run(null);
        escenario.run(null);
        historiaClinica.run(null);

        assertThat(contar("SELECT COUNT(*) FROM prestacion")).isEqualTo(6);
        assertThat(contar("SELECT COUNT(*) FROM profesional WHERE activo")).isEqualTo(3);
        assertThat(contar("SELECT COUNT(*) FROM sillon WHERE activo")).isEqualTo(2);
        assertThat(contar("SELECT COUNT(*) FROM horario_atencion")).isEqualTo(30);
        assertThat(contar("SELECT COUNT(*) FROM paciente")).isEqualTo(8);
        assertThat(contar("SELECT COUNT(*) FROM turno")).isEqualTo(turnos);
        assertThat(contar("SELECT COUNT(*) FROM lista_espera")).isEqualTo(2);
        assertThat(contar("SELECT COUNT(*) FROM fichas_clinicas")).isEqualTo(fichas);
        assertThat(contar("SELECT COUNT(*) FROM evoluciones_clinicas")).isEqualTo(evoluciones);
    }

    /** Lo que deja {@code AceptacionListaEsperaConcurrenciaMySqlTest} en una base compartida, más un turno. */
    private void sembrarResiduos() {
        jdbc.update("INSERT INTO usuario (email, credencial_hash, rol) VALUES "
                + "('mysql-le-a1b2c3@example.com', '$2a$10$hashDePrueba', 'recepcion')");
        jdbc.update("INSERT INTO prestacion (nombre, duracion_minutos) VALUES ('Limpieza MySQL a1b2c3', 30)");
        jdbc.update("INSERT INTO prestacion (nombre, duracion_minutos) VALUES ('Prestacion-0123456789ab', 30)");
        jdbc.update("INSERT INTO sillon (nombre) VALUES ('Sillon MySQL a1b2c3')");
        jdbc.update("INSERT INTO profesional (nombre, apellido, matricula, email) "
                + "VALUES ('Maria', 'Lopez', 'MMY-a1b2c3', 'maria-my-a1b2c3@example.com')");
        long prestacion = id("SELECT id FROM prestacion WHERE nombre = 'Limpieza MySQL a1b2c3'");
        long profesional = id("SELECT id FROM profesional WHERE email = 'maria-my-a1b2c3@example.com'");
        long sillon = id("SELECT id FROM sillon WHERE nombre = 'Sillon MySQL a1b2c3'");
        long usuario = id("SELECT id FROM usuario WHERE email = 'mysql-le-a1b2c3@example.com'");
        jdbc.update("INSERT INTO profesional_prestacion (profesional_id, prestacion_id) VALUES (?, ?)",
                profesional, prestacion);
        jdbc.update("INSERT INTO horario_atencion (profesional_id, dia_semana, hora_inicio, hora_fin) "
                + "VALUES (?, 1, '08:00:00', '18:00:00')", profesional);
        jdbc.update("INSERT INTO paciente (dni, nombre, apellido, telefono, email, creado_en) "
                + "VALUES ('41000001', 'Ana', 'Gomez', '1122334455', 'ana-my-a1b2c3@example.com', ?)",
                Timestamp.from(Instant.parse("2026-11-01T12:00:00Z")));
        long paciente = id("SELECT id FROM paciente WHERE dni = '41000001'");
        jdbc.update("INSERT INTO turno (paciente_id, profesional_id, sillon_id, prestacion_id, inicio, fin, estado, "
                + "origen, es_sobreturno, creado_por_usuario_id, creado_en, token_acceso) "
                + "VALUES (?, ?, ?, ?, ?, ?, 'cancelado', 'recepcion', FALSE, ?, ?, 'token-residuo-a1b2c3')",
                paciente, profesional, sillon, prestacion, Timestamp.from(Instant.parse("2026-12-01T12:00:00Z")),
                Timestamp.from(Instant.parse("2026-12-01T12:30:00Z")), usuario,
                Timestamp.from(Instant.parse("2026-11-01T12:00:00Z")));
        long turno = id("SELECT id FROM turno WHERE token_acceso = 'token-residuo-a1b2c3'");
        jdbc.update("INSERT INTO turno_historial (turno_id, accion, actor_tipo, usuario_id, ocurrido_en, valor_nuevo) "
                + "VALUES (?, 'creacion', 'usuario', ?, ?, 'estado=pendiente')", turno, usuario,
                Timestamp.from(Instant.parse("2026-11-01T12:00:00Z")));
    }

    /** Como en la base real: usuarios de prueba con email propio, vinculados a profesionales de prueba. */
    private void sembrarResiduosVinculados() {
        jdbc.update("INSERT INTO profesional (nombre, apellido, matricula, email) "
                + "VALUES ('Maria', 'Lopez', 'MMY-d4e5f6', 'maria-my-d4e5f6@example.com')");
        jdbc.update("INSERT INTO profesional (nombre, apellido, matricula, email) "
                + "VALUES ('Prof', 'Prueba', 'P-0123456789ab', 'prof-0123456789ab@example.com')");
        long maria = id("SELECT id FROM profesional WHERE email = 'maria-my-d4e5f6@example.com'");
        long prof = id("SELECT id FROM profesional WHERE email = 'prof-0123456789ab@example.com'");
        jdbc.update("INSERT INTO usuario (email, credencial_hash, rol, profesional_id) VALUES "
                + "('medico-a1b2c3@example.com', '$2a$10$hashDePrueba', 'profesional', ?)", maria);
        jdbc.update("INSERT INTO usuario (email, credencial_hash, rol, profesional_id) VALUES "
                + "('otro-a1b2c3@example.com', '$2a$10$hashDePrueba', 'profesional', ?)", prof);
        long otro = id("SELECT id FROM usuario WHERE email = 'otro-a1b2c3@example.com'");
        jdbc.update("UPDATE parametro SET actualizado_por = ?, actualizado_en = ? WHERE clave = 'whatsapp-plantilla'",
                otro, Timestamp.from(Instant.parse("2026-11-20T12:00:00Z")));
    }

    /** Lo que dejan las otras pruebas MySQL: emails con sufijo variable, matrícula MMY- y usuarios simultaneo-. */
    private void sembrarOtrasFirmasDePrueba() {
        jdbc.update("INSERT INTO profesional (nombre, apellido, email) "
                + "VALUES ('Sofía', 'Reloj', 'prof-hora-1a2b3c4d@example.com')");
        jdbc.update("INSERT INTO profesional (nombre, apellido, email) "
                + "VALUES ('Ana', 'Simultaneo', 'ana-simultaneo-1a2b3c4d@example.com')");
        jdbc.update("INSERT INTO profesional (nombre, apellido, matricula, email) "
                + "VALUES ('Maria', 'Lopez', 'MMY-z9y8x7', 'mlopez-z9y8x7@example.com')");
        jdbc.update("INSERT INTO usuario (email, credencial_hash, rol) VALUES "
                + "('simultaneo-uno-1a2b3c4d@example.com', '$2a$10$hashDePrueba', 'administrador')");
        jdbc.update("INSERT INTO usuario (email, credencial_hash, rol) VALUES "
                + "('mysql-xy-1a2b3c@example.com', '$2a$10$hashDePrueba', 'recepcion')");
        // Una profesional "Maria Lopez" de las pruebas sin matrícula ni email reconocibles.
        jdbc.update("INSERT INTO profesional (nombre, apellido, email) VALUES ('Maria', 'Lopez', 'ml@example.com')");
        // Pacientes de las pruebas de concurrencia que quedan si su propia limpieza falla a mitad de camino.
        String[][] pacientes = {
            {"42000001", "pacienteA@example.com"},
            {"42000002", "pacienteB@example.com"},
            {"42000003", "pacienteConcurrente@example.com"},
            {"42000004", "simultaneo@example.com"},
            {"42000005", "ana-42000005@example.com"},
            {"42000006", "luis-simultaneo-1a2b3c4d@example.com"},
        };
        for (String[] paciente : pacientes) {
            jdbc.update("INSERT INTO paciente (dni, nombre, apellido, telefono, email, creado_en) "
                    + "VALUES (?, 'Prueba', 'Concurrencia', '1122334455', ?, ?)",
                    paciente[0], paciente[1], Timestamp.from(Instant.parse("2026-11-01T12:00:00Z")));
        }
    }

    private long id(String sql) {
        return jdbc.queryForObject(sql, Long.class);
    }
}
