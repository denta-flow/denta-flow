package ar.dentaflow.infraestructura.seguridad.guardas;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.springframework.security.access.prepost.PreAuthorize;

/**
 * Guarda de rol (C-28, design D3): profesional o administrador. Lectura de la historia clínica: el
 * administrador la consulta en modo auditoría y recepción recibe 403 (Ley 26.529).
 */
@Documented
@Target({ElementType.METHOD, ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
@PreAuthorize("hasAnyRole('PROFESIONAL', 'ADMINISTRADOR')")
public @interface ProfesionalOAdministrador {
}
