package ar.dentaflow.infraestructura.seguridad;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

/** Spec recordatorios-turnos — "Disparo externo protegido por credencial de tarea" (design D7), sin Spring. */
class CredencialDeTareaFilterTest {

    private static final String TOKEN = "token-de-tarea-solo-para-pruebas-0123456789";

    /** Registra si la cadena siguió y con qué autenticación. */
    private static final class Cadena implements FilterChain {
        boolean siguio;
        final AtomicReference<Authentication> autenticacion = new AtomicReference<>();

        @Override
        public void doFilter(ServletRequest request, ServletResponse response) {
            siguio = true;
            autenticacion.set(SecurityContextHolder.getContext().getAuthentication());
        }
    }

    @AfterEach
    void limpiar() {
        SecurityContextHolder.clearContext();
    }

    private static MockHttpServletRequest pedido(String token) {
        MockHttpServletRequest pedido = new MockHttpServletRequest("POST", "/api/tareas/recordatorios");
        if (token != null) {
            pedido.addHeader(CredencialDeTareaFilter.HEADER, token);
        }
        return pedido;
    }

    @Test
    void conElTokenCorrectoSigueLaCadenaAutenticadoComoTarea() throws Exception {
        Cadena cadena = new Cadena();
        MockHttpServletResponse respuesta = new MockHttpServletResponse();

        new CredencialDeTareaFilter(TOKEN).doFilter(pedido(TOKEN), respuesta, cadena);

        assertThat(cadena.siguio).isTrue();
        assertThat(respuesta.getStatus()).isEqualTo(200);
        assertThat(cadena.autenticacion.get()).isNotNull();
        assertThat(cadena.autenticacion.get().isAuthenticated()).isTrue();
        assertThat(cadena.autenticacion.get().getAuthorities()).extracting(GrantedAuthority::getAuthority)
                .containsExactly(CredencialDeTareaFilter.AUTORIDAD);
        assertThat(SecurityContextHolder.getContext().getAuthentication())
                .as("no deja la autenticación pegada al hilo").isNull();
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"token-de-tarea-solo-para-pruebas-012345678X", "corto",
            "token-de-tarea-solo-para-pruebas-0123456789-y-mas", "Bearer token-de-tarea-solo-para-pruebas-0123456789"})
    void sinElTokenCorrectoResponde401SinSeguirLaCadena(String recibido) throws Exception {
        Cadena cadena = new Cadena();
        MockHttpServletResponse respuesta = new MockHttpServletResponse();

        new CredencialDeTareaFilter(TOKEN).doFilter(pedido(recibido), respuesta, cadena);

        assertThat(cadena.siguio).isFalse();
        assertNoAutorizado(respuesta);
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   ", "un-token-de-31-caracteres-justo"})
    void sinUnTokenConfiguradoValidoRechazaTodoInclusoElMismoValor(String configurado) throws Exception {
        assertThat(configurado == null ? 0 : configurado.length()).isLessThan(32);
        CredencialDeTareaFilter filtro = new CredencialDeTareaFilter(configurado);
        Cadena cadena = new Cadena();
        MockHttpServletResponse respuesta = new MockHttpServletResponse();

        filtro.doFilter(pedido(configurado), respuesta, cadena);

        assertThat(filtro.habilitado()).isFalse();
        assertThat(cadena.siguio).isFalse();
        assertNoAutorizado(respuesta);
    }

    @Test
    void conUnTokenDe32CaracteresQuedaHabilitado() {
        assertThat(new CredencialDeTareaFilter("x".repeat(32)).habilitado()).isTrue();
        assertThat(new CredencialDeTareaFilter(TOKEN).toString()).doesNotContain(TOKEN);
    }

    private static void assertNoAutorizado(MockHttpServletResponse respuesta) throws Exception {
        assertThat(respuesta.getStatus()).isEqualTo(401);
        assertThat(respuesta.getContentType()).startsWith("application/problem+json");
        assertThat(respuesta.getHeader("WWW-Authenticate")).isEqualTo("Tarea").doesNotContain("Bearer");
        assertThat(respuesta.getContentAsString()).contains("\"status\":401").doesNotContain(TOKEN);
    }
}
