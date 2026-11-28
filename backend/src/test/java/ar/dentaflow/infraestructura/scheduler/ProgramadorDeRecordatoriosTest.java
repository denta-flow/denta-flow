package ar.dentaflow.infraestructura.scheduler;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import ar.dentaflow.aplicacion.notificaciones.EjecutarAvisosProgramados;
import java.lang.reflect.Method;
import java.util.List;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.env.YamlPropertySourceLoader;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.ApplicationContext;
import org.springframework.core.env.PropertySource;
import org.springframework.core.io.ClassPathResource;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.test.context.ActiveProfiles;

/** Spec recordatorios-turnos — "Disparo local programado" (C-18 design D8, C-22 design D6). */
class ProgramadorDeRecordatoriosTest {

    private final ApplicationContextRunner contexto = new ApplicationContextRunner()
            .withUserConfiguration(ConfiguracionProgramadorDeRecordatorios.class)
            .withBean(EjecutarAvisosProgramados.class, () -> mock(EjecutarAvisosProgramados.class));

    @Test
    void sinLaPropiedadNoHayProgramador() {
        contexto.run(ctx -> assertThat(ctx).doesNotHaveBean(ProgramadorDeRecordatorios.class));
        contexto.withPropertyValues("app.recordatorios.programador-habilitado=false")
                .run(ctx -> assertThat(ctx).doesNotHaveBean(ProgramadorDeRecordatorios.class));
    }

    @Test
    void conLaPropiedadElProgramadorEjecutaLosRecordatoriosYLosSegundosAvisos() {
        contexto.withPropertyValues("app.recordatorios.programador-habilitado=true").run(ctx -> {
            assertThat(ctx).hasSingleBean(ProgramadorDeRecordatorios.class);

            ctx.getBean(ProgramadorDeRecordatorios.class).ejecutar();

            verify(ctx.getBean(EjecutarAvisosProgramados.class), times(1)).ejecutar();
        });
    }

    @Test
    void seProgramaCadaQuinceMinutos() throws NoSuchMethodException {
        Method metodo = ProgramadorDeRecordatorios.class.getMethod("ejecutar");
        Scheduled programacion = metodo.getAnnotation(Scheduled.class);

        assertThat(programacion.fixedDelayString()).isEqualTo("PT15M");
        assertThat(programacion.initialDelayString()).isEqualTo("PT1M");
    }

    @Test
    void elPerfilDevLoHabilitaYElComunLoDejaApagado() throws Exception {
        assertThat(propiedad("application-dev.yml")).isEqualTo(true);
        assertThat(propiedad("application.yml")).isEqualTo(false);
    }

    private static Object propiedad(String archivo) throws Exception {
        List<PropertySource<?>> fuentes = new YamlPropertySourceLoader().load(archivo, new ClassPathResource(archivo));
        return fuentes.get(0).getProperty("app.recordatorios.programador-habilitado");
    }

    @Nested
    @SpringBootTest
    @ActiveProfiles("test")
    class EnElPerfilDePruebas {

        @Autowired
        private ApplicationContext aplicacion;

        @Test
        void noHayNingunaEjecucionProgramada() {
            assertThat(aplicacion.getBeansOfType(ProgramadorDeRecordatorios.class)).isEmpty();
        }
    }
}
