package ar.dentaflow.infraestructura.seed;

import ar.dentaflow.aplicacion.usuarios.ServicioDeUsuarios;
import ar.dentaflow.dominio.comun.ConflictoException;
import ar.dentaflow.dominio.comun.ValidacionDeDominioException;
import ar.dentaflow.dominio.recursos.Profesional;
import ar.dentaflow.dominio.recursos.ProfesionalRepositorio;
import ar.dentaflow.dominio.usuarios.Rol;
import ar.dentaflow.dominio.usuarios.UsuarioRepositorio;
import java.util.Locale;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Usuario profesional de demostración (C-28, design D10): {@code profesional@dentaflow.local}, vinculado a Laura Méndez,
 * para recorrer la historia clínica en {@code dev}. Solo se crea si existe {@code APP_SEED_PROFESIONAL_PASSWORD}; la
 * contraseña nunca está en el repositorio ni en el log. Es idempotente: no hace nada si el usuario ya existe o si Laura
 * ya tiene un usuario.
 */
@Component
@Order(3)
@ConditionalOnProperty(name = "app.seed.demo", havingValue = "true")
public class SeedProfesionalDemo implements ApplicationRunner {

    static final String EMAIL = "profesional@dentaflow.local";

    private static final Logger LOG = LoggerFactory.getLogger(SeedProfesionalDemo.class);

    private final UsuarioRepositorio usuarios;
    private final ProfesionalRepositorio profesionales;
    private final ServicioDeUsuarios servicio;
    private final String contrasena;

    public SeedProfesionalDemo(UsuarioRepositorio usuarios, ProfesionalRepositorio profesionales,
            ServicioDeUsuarios servicio, @Value("${app.seed.profesional-password:}") String contrasena) {
        this.usuarios = usuarios;
        this.profesionales = profesionales;
        this.servicio = servicio;
        this.contrasena = contrasena;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (contrasena == null || contrasena.isBlank()) {
            LOG.info("Usuario profesional de demostración omitido: definí APP_SEED_PROFESIONAL_PASSWORD para crearlo");
            return;
        }
        if (usuarios.buscarPorEmail(EMAIL).isPresent()) {
            LOG.info("Usuario profesional de demostración omitido: ya existe");
            return;
        }
        Optional<Profesional> laura = profesionales.listarActivos().stream()
                .filter(p -> SeedRecursosDemo.EMAIL_LAURA.equals(p.getEmail().toLowerCase(Locale.ROOT)))
                .findFirst();
        if (laura.isEmpty()) {
            LOG.info("Usuario profesional de demostración omitido: falta la profesional de demostración");
            return;
        }
        if (usuarios.existeUsuarioDelProfesional(laura.get().getId())) {
            LOG.info("Usuario profesional de demostración omitido: la profesional ya tiene un usuario");
            return;
        }
        try {
            servicio.crearVerificado(EMAIL, contrasena, Rol.PROFESIONAL, laura.get().getId());
            LOG.info("Usuario profesional de demostración creado a partir de APP_SEED_PROFESIONAL_PASSWORD");
        } catch (ValidacionDeDominioException | ConflictoException e) {
            LOG.warn("No se pudo crear el usuario profesional de demostración: {}", e.getMessage());
        }
    }
}
