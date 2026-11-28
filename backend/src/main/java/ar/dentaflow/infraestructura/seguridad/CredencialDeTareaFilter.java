package ar.dentaflow.infraestructura.seguridad;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Autentica las tareas programadas que dispara un cron externo (C-18, design D7): el header {@value #HEADER} tiene
 * que ser igual a {@code APP_TAREAS_TOKEN}. Compara los SHA-256 de los dos valores con
 * {@link MessageDigest#isEqual}, así el tiempo no depende de cuántos caracteres coinciden ni del largo. Si el token
 * configurado falta o tiene menos de {@value #LONGITUD_MINIMA} caracteres, rechaza todo (falla cerrado).
 *
 * <p>No es un {@code @Bean}: Spring Boot registraría el filtro para todas las rutas. Lo crea la cadena de
 * {@code /api/tareas/**} de {@link ConfiguracionSeguridad}.
 */
public final class CredencialDeTareaFilter extends OncePerRequestFilter {

    public static final String HEADER = "X-Tarea-Token";
    public static final String AUTORIDAD = "TAREA";
    static final int LONGITUD_MINIMA = 32;

    private final byte[] huellaEsperada;

    public CredencialDeTareaFilter(String tokenConfigurado) {
        boolean valido = tokenConfigurado != null && !tokenConfigurado.isBlank()
                && tokenConfigurado.length() >= LONGITUD_MINIMA;
        this.huellaEsperada = valido ? huella(tokenConfigurado) : null;
    }

    /** {@code false} si no hay un token configurado válido: el endpoint queda deshabilitado. */
    public boolean habilitado() {
        return huellaEsperada != null;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String recibido = request.getHeader(HEADER);
        if (!coincide(recibido)) {
            response.setHeader(HttpHeaders.WWW_AUTHENTICATE, "Tarea");
            RespuestasDeSeguridad.escribir(response, HttpServletResponse.SC_UNAUTHORIZED, "Credencial de tarea requerida",
                    "Esta operación solo la puede disparar la tarea programada");
            return;
        }
        SecurityContext contexto = SecurityContextHolder.createEmptyContext();
        contexto.setAuthentication(UsernamePasswordAuthenticationToken.authenticated("tarea-programada", null,
                List.of(new SimpleGrantedAuthority(AUTORIDAD))));
        SecurityContextHolder.setContext(contexto);
        try {
            chain.doFilter(request, response);
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    private boolean coincide(String recibido) {
        if (huellaEsperada == null || recibido == null || recibido.isEmpty()) {
            return false;
        }
        return MessageDigest.isEqual(huellaEsperada, huella(recibido));
    }

    private static byte[] huella(String valor) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(valor.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 no disponible", e);
        }
    }

    @Override
    public String toString() {
        return "CredencialDeTareaFilter[habilitado=" + habilitado() + "]";
    }
}
