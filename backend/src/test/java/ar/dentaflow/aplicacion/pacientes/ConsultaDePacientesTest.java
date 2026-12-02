package ar.dentaflow.aplicacion.pacientes;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import ar.dentaflow.dominio.pacientes.PacienteRepositorio;
import ar.dentaflow.dominio.usuarios.Rol;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentMatchers;
import org.springframework.security.access.AccessDeniedException;

/** Spec panel-pacientes (C-27, design D1 y D3): armado del criterio de búsqueda y alcance del rol profesional. */
@DisplayName("Consulta de pacientes del panel")
class ConsultaDePacientesTest {

    @Test
    @DisplayName("normaliza espacios y mayúsculas y escapa los comodines de LIKE")
    void escapaComodines() {
        CriterioDePacientes criterio = ConsultaDePacientes.criterio("  Ana   100%_Gó!mez ", null, 0, 10);

        assertThat(criterio.patron()).isEqualTo("%ana 100!%!_gó!!mez%");
        assertThat(criterio.prefijoDni()).isNull();
    }

    @Test
    @DisplayName("un texto de solo dígitos con puntos también busca por prefijo de DNI")
    void dniConPuntos() {
        CriterioDePacientes criterio = ConsultaDePacientes.criterio("30.123.456", 7L, 1, 20);

        assertThat(criterio.prefijoDni()).isEqualTo("30123456%");
        assertThat(criterio.profesionalId()).isEqualTo(7L);
        assertThat(criterio.pagina()).isEqualTo(1);
        assertThat(criterio.tamano()).isEqualTo(20);
    }

    @Test
    @DisplayName("sin texto no filtra, y el criterio no imprime lo buscado")
    void sinTexto() {
        CriterioDePacientes vacio = ConsultaDePacientes.criterio("   ", null, 0, 10);

        assertThat(vacio.patron()).isNull();
        assertThat(vacio.prefijoDni()).isNull();
        assertThat(ConsultaDePacientes.criterio("30123456", null, 0, 10).toString()).doesNotContain("30123456");
    }

    @Test
    @DisplayName("un usuario profesional sin profesional vinculado no consulta nada (403)")
    void profesionalSinVinculo() {
        LecturaDePacientes lectura = mock(LecturaDePacientes.class);
        ConsultaDePacientes consulta = new ConsultaDePacientes(lectura, mock(PacienteRepositorio.class));

        assertThatThrownBy(() -> consulta.buscar("ana", null, null, Rol.PROFESIONAL, null))
                .isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> consulta.ficha(1L, Rol.PROFESIONAL, null)).isInstanceOf(AccessDeniedException.class);
        verify(lectura, never()).buscar(ArgumentMatchers.any());
    }
}
