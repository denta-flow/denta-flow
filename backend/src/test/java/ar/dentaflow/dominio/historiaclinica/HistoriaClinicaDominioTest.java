package ar.dentaflow.dominio.historiaclinica;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import ar.dentaflow.dominio.comun.ValidacionDeDominioException;
import java.time.Instant;
import java.time.LocalDate;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** Spec historia-clinica (C-28): reglas del dominio en Java puro, sin Spring ni JPA. Datos ficticios. */
@DisplayName("Historia clínica — dominio")
class HistoriaClinicaDominioTest {

    private static final Instant AHORA = Instant.parse("2026-12-02T15:00:00Z");
    private static final LocalDate HOY = LocalDate.of(2026, 12, 2);

    private static ContenidoDeEvolucion evolucion(String pieza, String diagnostico) {
        return new ContenidoDeEvolucion(null, HOY, pieza, diagnostico, "Restauración con resina", "Evitar alimentos duros",
                null);
    }

    @Nested
    @DisplayName("pieza dental FDI")
    class Piezas {

        @ParameterizedTest
        @ValueSource(strings = {"11", "18", "21", "28", "31", "38", "41", "48", "general", " 36 "})
        void aceptaLasPiezasPermanentesYGeneral(String codigo) {
            assertThat(PiezaDental.esValida(codigo)).isTrue();
        }

        @ParameterizedTest
        @ValueSource(strings = {"10", "19", "29", "49", "51", "0", "", "abc", "1a"})
        void rechazaCodigosFueraDeLaNomenclatura(String codigo) {
            assertThat(PiezaDental.esValida(codigo)).isFalse();
        }

        @Test
        void hayTreintaYDosPiezasMasGeneral() {
            assertThat(PiezaDental.codigos()).hasSize(33).startsWith("11").endsWith("general");
        }
    }

    @Nested
    @DisplayName("contenido de una evolución")
    class Contenido {

        @Test
        void normalizaLosTextosYLaPieza() {
            ContenidoDeEvolucion contenido = new ContenidoDeEvolucion(7L, HOY, " 36 ", "  Caries oclusal ", "Resina",
                    "  ", null);
            assertThat(contenido.piezaDental()).isEqualTo("36");
            assertThat(contenido.diagnostico()).isEqualTo("Caries oclusal");
            assertThat(contenido.indicacionesPostoperatorias()).isNull();
        }

        @Test
        void exigeFechaPiezaDiagnosticoYTratamiento() {
            assertThatThrownBy(() -> new ContenidoDeEvolucion(null, null, "36", "x", "y", null, null))
                    .isInstanceOf(ValidacionDeDominioException.class).hasMessageContaining("fecha de atención");
            assertThatThrownBy(() -> evolucion("19", "Caries"))
                    .isInstanceOf(ValidacionDeDominioException.class).hasMessageContaining("pieza dental");
            assertThatThrownBy(() -> evolucion("36", " "))
                    .isInstanceOf(ValidacionDeDominioException.class).hasMessageContaining("diagnóstico");
            assertThatThrownBy(() -> new ContenidoDeEvolucion(null, HOY, "36", "Caries", null, null, null))
                    .isInstanceOf(ValidacionDeDominioException.class).hasMessageContaining("tratamiento");
        }

        @Test
        void rechazaTextosLargosSinRepetirlos() {
            String largo = "secreto".repeat(300);
            assertThatThrownBy(() -> evolucion("36", largo))
                    .isInstanceOf(ValidacionDeDominioException.class)
                    .hasMessageContaining("2000")
                    .satisfies(e -> assertThat(e.getMessage()).doesNotContain("secreto"));
        }
    }

    @Nested
    @DisplayName("evolución clínica")
    class Evoluciones {

        @Test
        void unaEvolucionNuevaNoFueEditadaYEsDeSuAutor() {
            EvolucionClinica evolucion = EvolucionClinica.nueva(5L, 9L, evolucion("36", "Caries"), AHORA);
            assertThat(evolucion.esDe(9L)).isTrue();
            assertThat(evolucion.esDe(10L)).isFalse();
            assertThat(evolucion.getCreadoEn()).isEqualTo(AHORA);
            assertThat(evolucion.getActualizadoEn()).isEqualTo(AHORA);
        }

        @Test
        void editarDevuelveLaVersionAnteriorYCambiaElContenido() {
            EvolucionClinica evolucion = EvolucionClinica.nueva(5L, 9L, evolucion("36", "Caries"), AHORA);
            Instant despues = AHORA.plusSeconds(3600);
            VersionDeEvolucion anterior = evolucion.editar(evolucion("37", "Caries profunda"), despues);
            assertThat(anterior.getDiagnostico()).isEqualTo("Caries");
            assertThat(anterior.getPiezaDental()).isEqualTo("36");
            assertThat(anterior.getEscritoEn()).isEqualTo(AHORA);
            assertThat(anterior.getReemplazadoEn()).isEqualTo(despues);
            assertThat(evolucion.getDiagnostico()).isEqualTo("Caries profunda");
            assertThat(evolucion.getPiezaDental()).isEqualTo("37");
            assertThat(evolucion.getActualizadoEn()).isEqualTo(despues);
            assertThat(evolucion.getCreadoEn()).isEqualTo(AHORA);
        }
    }

    @Nested
    @DisplayName("antecedentes")
    class Antecedentes {

        @Test
        void normalizaYValidaLosLargos() {
            ContenidoDeFicha contenido = new ContenidoDeFicha(" Penicilina ", "", null, "Ansiedad al torno");
            assertThat(contenido.alergias()).isEqualTo("Penicilina");
            assertThat(contenido.medicacionActual()).isNull();
            assertThatThrownBy(() -> new ContenidoDeFicha("a".repeat(1001), null, null, null))
                    .isInstanceOf(ValidacionDeDominioException.class).hasMessageContaining("alergias")
                    .hasMessageContaining("1000");
            assertThatThrownBy(() -> new ContenidoDeFicha(null, null, "a".repeat(2001), null))
                    .isInstanceOf(ValidacionDeDominioException.class).hasMessageContaining("2000");
        }

        @Test
        void actualizarDevuelveLaVersionAnterior() {
            FichaClinica ficha = FichaClinica.nueva(5L, new ContenidoDeFicha("Penicilina", null, null, null), 9L, AHORA);
            assertThat(ficha.tieneAlergias()).isTrue();
            Instant despues = AHORA.plusSeconds(60);
            VersionDeFichaClinica anterior = ficha.actualizar(new ContenidoDeFicha(null, "Ibuprofeno", null, null), 10L,
                    despues);
            assertThat(anterior.getAlergias()).isEqualTo("Penicilina");
            assertThat(anterior.getEscritoPorProfesionalId()).isEqualTo(9L);
            assertThat(anterior.getEscritoEn()).isEqualTo(AHORA);
            assertThat(anterior.getReemplazadoEn()).isEqualTo(despues);
            assertThat(ficha.tieneAlergias()).isFalse();
            assertThat(ficha.getActualizadoPorProfesionalId()).isEqualTo(10L);
            assertThat(ficha.getActualizadoEn()).isEqualTo(despues);
        }
    }
}
