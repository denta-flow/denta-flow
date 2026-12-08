package ar.dentaflow.infraestructura.seed;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import ar.dentaflow.aplicacion.usuarios.ServicioDeUsuarios;
import ar.dentaflow.dominio.comun.ValidacionDeDominioException;
import ar.dentaflow.dominio.recursos.Profesional;
import ar.dentaflow.dominio.recursos.ProfesionalRepositorio;
import ar.dentaflow.dominio.usuarios.Rol;
import ar.dentaflow.dominio.usuarios.Usuario;
import ar.dentaflow.dominio.usuarios.UsuarioRepositorio;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

/** Spec seed-demo "Usuario profesional de demostración" (C-28, design D10). La contraseña nunca va al log. */
@ExtendWith(OutputCaptureExtension.class)
class SeedProfesionalDemoTest {

    private static final String CONTRASENA = "contrasena-de-demo-ficticia";
    private static final long LAURA = 7L;

    private final UsuarioRepositorio usuarios = mock(UsuarioRepositorio.class);
    private final ProfesionalRepositorio profesionales = mock(ProfesionalRepositorio.class);
    private final ServicioDeUsuarios servicio = mock(ServicioDeUsuarios.class);

    @BeforeEach
    void laura() {
        Profesional laura = mock(Profesional.class);
        when(laura.getId()).thenReturn(LAURA);
        when(laura.getEmail()).thenReturn(SeedRecursosDemo.EMAIL_LAURA);
        when(profesionales.listarActivos()).thenReturn(List.of(laura));
        when(usuarios.buscarPorEmail(SeedProfesionalDemo.EMAIL)).thenReturn(Optional.empty());
    }

    private SeedProfesionalDemo seed(String contrasena) {
        return new SeedProfesionalDemo(usuarios, profesionales, servicio, contrasena);
    }

    @Test
    void conLaVariableCreaElUsuarioVinculadoALauraMendez() throws Exception {
        seed(CONTRASENA).run(null);

        verify(servicio).crearVerificado("profesional@dentaflow.local", CONTRASENA, Rol.PROFESIONAL, LAURA);
    }

    @Test
    void sinLaVariableLoOmiteYLoAvisa(CapturedOutput salida) throws Exception {
        seed("").run(null);
        seed(null).run(null);

        verify(servicio, never()).crearVerificado(anyString(), anyString(), any(), any());
        assertThat(salida.getOut()).contains("APP_SEED_PROFESIONAL_PASSWORD");
    }

    @Test
    void siElUsuarioYaExisteNoLoDuplica() throws Exception {
        when(usuarios.buscarPorEmail(SeedProfesionalDemo.EMAIL)).thenReturn(Optional.of(mock(Usuario.class)));

        seed(CONTRASENA).run(null);

        verify(servicio, never()).crearVerificado(anyString(), anyString(), any(), any());
    }

    @Test
    void siLauraYaTieneUsuarioLoOmite() throws Exception {
        when(usuarios.existeUsuarioDelProfesional(LAURA)).thenReturn(true);

        seed(CONTRASENA).run(null);

        verify(servicio, never()).crearVerificado(anyString(), anyString(), any(), any());
    }

    @Test
    void conUnaContrasenaInvalidaAvisaSinMostrarla(CapturedOutput salida) throws Exception {
        when(servicio.crearVerificado(SeedProfesionalDemo.EMAIL, "corta", Rol.PROFESIONAL, LAURA))
                .thenThrow(new ValidacionDeDominioException("La contraseña debe tener al menos 8 caracteres"));

        seed("corta").run(null);

        assertThat(salida.getOut()).contains("al menos 8 caracteres").doesNotContain("\"corta\"");
        assertThat(salida.getOut()).doesNotContain(CONTRASENA);
    }
}
