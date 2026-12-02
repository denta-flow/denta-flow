package ar.dentaflow.infraestructura.persistencia.turnos;

import java.util.List;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Borrado de los turnos que dejaron las pruebas {@code it-mysql} en la base local de desarrollo (C-26, design D7).
 * Vive en la persistencia de turnos, el único lugar fuera de {@code ServicioDeTurnos} que puede escribir la tabla
 * {@code turno} (spec turnos, "Única vía de escritura de turnos"). No crea ni mueve turnos, así que no participa de
 * la prevención de solapamientos. Solo existe con {@code app.seed.demo=true} (nunca en producción) y recibe ids ya
 * filtrados por los patrones exclusivos de las pruebas. Debe llamarse dentro de la transacción de quien limpia.
 */
@Component
@ConditionalOnProperty(name = "app.seed.demo", havingValue = "true")
public class PurgaDeTurnosDeResiduos {

    private final JdbcTemplate jdbc;

    public PurgaDeTurnosDeResiduos(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Borra los turnos indicados y lo que depende de ellos, en orden de claves foráneas. Devuelve las filas borradas. */
    public int purgar(List<Long> turnoIds) {
        if (turnoIds.isEmpty()) {
            return 0;
        }
        String ids = String.join(",", turnoIds.stream().map(String::valueOf).toList());
        int total = jdbc.update("DELETE FROM turno_historial WHERE turno_id IN (" + ids + ")");
        total += jdbc.update("DELETE FROM notificacion WHERE turno_id IN (" + ids + ")");
        total += jdbc.update("DELETE FROM lista_espera WHERE turno_origen_id IN (" + ids + ") "
                + "OR turno_creado_id IN (" + ids + ")");
        total += jdbc.update("DELETE FROM turno WHERE id IN (" + ids + ")");
        return total;
    }
}
