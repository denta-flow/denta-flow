package ar.dentaflow.infraestructura.seguridad.guardas;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.springframework.security.access.prepost.PreAuthorize;

/**
 * Guarda de las tareas programadas (C-18, design D7): solo la autoridad {@code TAREA}, que otorga
 * {@code CredencialDeTareaFilter} con el header {@code X-Tarea-Token}. Ningún rol del personal la tiene.
 */
@Documented
@Target({ElementType.METHOD, ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
@PreAuthorize("hasAuthority('TAREA')")
public @interface SoloTareaProgramada {
}
