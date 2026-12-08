package ar.dentaflow.infraestructura.persistencia.usuarios;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.UUID;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;

/**
 * C-32 (design D1) — la migración {@code V032_1} deja verificados a los usuarios que ya existían, los nuevos nacen
 * pendientes y el hash del token es único. Usa una base H2 propia, separada de la del contexto de Spring.
 */
class MigracionVerificacionEmailTest {

    @Test
    void losUsuariosExistentesQuedanVerificadosYLosNuevosPendientes() throws SQLException {
        String url = "jdbc:h2:mem:migracion-" + UUID.randomUUID() + ";MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1";
        Flyway.configure().dataSource(url, "sa", "").target("029.1").load().migrate();

        try (Connection conexion = DriverManager.getConnection(url, "sa", "");
                Statement sql = conexion.createStatement()) {
            sql.executeUpdate("INSERT INTO usuario (email, credencial_hash, rol, activo) "
                    + "VALUES ('previo@example.com', 'hash', 'recepcion', TRUE)");

            Flyway.configure().dataSource(url, "sa", "").load().migrate();

            sql.executeUpdate("INSERT INTO usuario (email, credencial_hash, rol, activo) "
                    + "VALUES ('nuevo@example.com', 'hash', 'recepcion', TRUE)");
            assertThat(verificado(sql, "previo@example.com")).isTrue();
            assertThat(verificado(sql, "nuevo@example.com")).isFalse();

            sql.executeUpdate("UPDATE usuario SET token_verificacion_email = '" + "a".repeat(64)
                    + "' WHERE email = 'nuevo@example.com'");
            assertThatThrownBy(() -> sql.executeUpdate("UPDATE usuario SET token_verificacion_email = '"
                    + "a".repeat(64) + "' WHERE email = 'previo@example.com'"))
                    .isInstanceOf(SQLException.class);
        }
    }

    private static boolean verificado(Statement sql, String email) throws SQLException {
        try (ResultSet fila = sql.executeQuery("SELECT email_verificado FROM usuario WHERE email = '" + email + "'")) {
            assertThat(fila.next()).isTrue();
            return fila.getBoolean(1);
        }
    }
}
