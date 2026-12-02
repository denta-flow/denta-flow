package ar.dentaflow.infraestructura.seguridad.guardas;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.springframework.security.access.prepost.PreAuthorize;

/**
 * Guarda de rol (C-28, design D3): solo el profesional. Escritura de la historia clínica; el servicio
 * verifica además que haya atendido al paciente y que sea el autor de la evolución que edita.
 */
@Documented
@Target({ElementType.METHOD, ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
@PreAuthorize("hasRole('PROFESIONAL')")
public @interface SoloProfesional {
}
