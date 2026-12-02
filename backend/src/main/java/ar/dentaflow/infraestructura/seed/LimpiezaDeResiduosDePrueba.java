package ar.dentaflow.infraestructura.seed;

import ar.dentaflow.infraestructura.persistencia.turnos.PurgaDeTurnosDeResiduos;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Limpieza de los residuos que dejan las pruebas {@code it-mysql} cuando comparten la base local con {@code dev}
 * (C-26, design D7). Solo existe con {@code app.seed.demo=true} y corre antes del seed. Borra únicamente filas que
 * siguen patrones exclusivos de las pruebas (nombres {@code Limpieza MySQL …}, {@code Prestacion-…}, la profesional {@code Maria Lopez},
 * {@code Sillon MySQL …}, {@code Sillon-…} y emails de prueba de {@code example.com}) y lo que depende de ellas, en
 * orden de claves foráneas y en una sola transacción. Los turnos los borra {@link PurgaDeTurnosDeResiduos}, en la
 * persistencia de turnos (única vía de escritura de la tabla). Nunca escribe datos personales en el log.
 */
@Component
@Order(0)
@ConditionalOnProperty(name = "app.seed.demo", havingValue = "true")
public class LimpiezaDeResiduosDePrueba implements ApplicationRunner {

    private static final Logger LOG = LoggerFactory.getLogger(LimpiezaDeResiduosDePrueba.class);

    // Firmas de las pruebas (EscenarioDeAgendaJdbc, LecturaDeAgendaBase, AceptacionListaEsperaConcurrenciaMySqlTest,
    // AltaSimultaneaHorariosMySqlTest, HorarioAtencionHoraLocalMySqlTest, EdicionSimultaneaParametrosMySqlTest…).
    private static final String PRESTACIONES = "SELECT id FROM prestacion WHERE nombre LIKE 'Limpieza MySQL %' "
            + "OR nombre LIKE 'Prestacion-%'";
    private static final String SILLONES = "SELECT id FROM sillon WHERE nombre LIKE 'Sillon MySQL %' "
            + "OR nombre LIKE 'Sillon-%'";
    private static final String PROFESIONALES = "SELECT id FROM profesional WHERE email LIKE '%-my-%@example.com' "
            + "OR email LIKE 'prof-%@example.com' OR email LIKE '%-simultaneo-%@example.com' "
            + "OR matricula LIKE 'MMY-%' OR (nombre = 'Maria' AND apellido = 'Lopez')";
    /** Los de prueba por su email y, aunque su email no lo delate, los vinculados a un profesional de prueba. */
    private static final String USUARIOS = "SELECT id FROM usuario WHERE email LIKE 'mysql-%@example.com' "
            + "OR email LIKE 'agenda-%@example.com' OR email LIKE 'simultaneo-%@example.com' "
            + "OR profesional_id IN (" + PROFESIONALES + ")";
    private static final String TURNOS = "SELECT id FROM turno WHERE prestacion_id IN (" + PRESTACIONES + ") "
            + "OR sillon_id IN (" + SILLONES + ") OR profesional_id IN (" + PROFESIONALES + ") "
            + "OR creado_por_usuario_id IN (" + USUARIOS + ")";
    /** También los de las pruebas de concurrencia, si su propia limpieza se cortó a mitad de camino. */
    private static final String PACIENTES_DE_PRUEBA = "SELECT id FROM paciente WHERE (email LIKE '%-my-%@example.com' "
            + "OR email LIKE 'pac-%@example.com' OR email LIKE 'paciente%@example.com' "
            + "OR email LIKE 'ana-%@example.com' OR email LIKE 'simultaneo@example.com' "
            + "OR email LIKE '%-simultaneo-%@example.com') AND id NOT IN (SELECT paciente_id FROM turno) "
            + "AND id NOT IN (SELECT paciente_id FROM lista_espera)";

    private final JdbcTemplate jdbc;
    private final TransactionTemplate transaccion;
    private final PurgaDeTurnosDeResiduos purga;

    public LimpiezaDeResiduosDePrueba(JdbcTemplate jdbc, TransactionTemplate transaccion, PurgaDeTurnosDeResiduos purga) {
        this.jdbc = jdbc;
        this.transaccion = transaccion;
        this.purga = purga;
    }

    /** Nunca frena el arranque: si algo falla, la transacción se deshace y queda un aviso en el log. */
    @Override
    public void run(ApplicationArguments args) {
        try {
            Integer borradas = transaccion.execute(estado -> limpiar());
            if (borradas != null && borradas > 0) {
                LOG.info("Limpieza de residuos de pruebas: {} filas retiradas de la base de desarrollo", borradas);
            }
        } catch (DataAccessException e) {
            LOG.warn("No se pudieron limpiar los residuos de las pruebas; la aplicación sigue: {}",
                    e.getMostSpecificCause().getClass().getSimpleName());
        }
    }

    private int limpiar() {
        int total = purga.purgar(jdbc.queryForList(TURNOS, Long.class));
        total += jdbc.update("DELETE FROM lista_espera WHERE prestacion_id IN (" + PRESTACIONES + ") "
                + "OR profesional_id IN (" + PROFESIONALES + ") OR profesional_ofrecido_id IN (" + PROFESIONALES
                + ") OR creado_por_usuario_id IN (" + USUARIOS + ")");
        total += jdbc.update("DELETE FROM bloqueo WHERE profesional_id IN (" + PROFESIONALES + ") "
                + "OR sillon_id IN (" + SILLONES + ") OR modificado_por IN (" + USUARIOS + ")");
        total += jdbc.update("DELETE FROM horario_atencion WHERE profesional_id IN (" + PROFESIONALES + ")");
        total += jdbc.update("DELETE FROM profesional_prestacion WHERE profesional_id IN (" + PROFESIONALES + ") "
                + "OR prestacion_id IN (" + PRESTACIONES + ")");
        total += retirar("paciente", PACIENTES_DE_PRUEBA, null);
        total += retirar("usuario", USUARIOS, "activo");
        total += retirar("profesional", PROFESIONALES, "activo");
        total += retirar("sillon", SILLONES, "activo");
        total += retirar("prestacion", PRESTACIONES, "activa");
        return total;
    }

    /**
     * Borra fila por fila. Si una sigue referenciada (por ejemplo, un usuario que firmó un parámetro), la desactiva:
     * recursos y usuarios se dan de baja así (V003, V004) y dejan de verse en el catálogo y en los selectores. Los ids
     * se leen antes porque MySQL no permite borrar de una tabla con una subconsulta sobre la misma tabla.
     */
    private int retirar(String tabla, String consultaDeIds, String columnaActiva) {
        int total = 0;
        for (Long id : jdbc.queryForList(consultaDeIds, Long.class)) {
            try {
                total += jdbc.update("DELETE FROM " + tabla + " WHERE id = ?", id);
            } catch (DataIntegrityViolationException referenciada) {
                if (columnaActiva != null) {
                    total += jdbc.update("UPDATE " + tabla + " SET " + columnaActiva + " = FALSE WHERE id = ?", id);
                }
            }
        }
        return total;
    }
}
