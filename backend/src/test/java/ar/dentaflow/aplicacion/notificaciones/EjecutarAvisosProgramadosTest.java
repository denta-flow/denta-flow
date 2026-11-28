package ar.dentaflow.aplicacion.notificaciones;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import ar.dentaflow.dominio.notificaciones.ResumenDeEjecucion;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;

/** Spec recordatorios-turnos — "Disparo externo protegido por credencial de tarea" (C-22 design D6). */
class EjecutarAvisosProgramadosTest {

    private final EnviarRecordatorios recordatorios = mock(EnviarRecordatorios.class);
    private final EnviarReintentosDeConfirmacion reintentos = mock(EnviarReintentosDeConfirmacion.class);
    private final EjecutarAvisosProgramados tarea = new EjecutarAvisosProgramados(recordatorios, reintentos);

    @Test
    void ejecutaLosRecordatoriosYDespuesLosSegundosAvisos() {
        when(recordatorios.ejecutar()).thenReturn(new ResumenDeEjecucion(3, 1, 1, 1));
        when(reintentos.ejecutar()).thenReturn(new ResumenDeEjecucion(2, 2, 0, 0));

        ResumenDeTareaDeAvisos resumen = tarea.ejecutar();

        InOrder orden = inOrder(recordatorios, reintentos);
        orden.verify(recordatorios).ejecutar();
        orden.verify(reintentos).ejecutar();
        assertThat(resumen).isEqualTo(new ResumenDeTareaDeAvisos(3, 1, 1, 1, new ResumenDeEjecucion(2, 2, 0, 0)));
    }

    @Test
    void unaFallaDeLosSegundosAvisosDejaLosRecordatoriosYDevuelveReintentosVacio() {
        when(recordatorios.ejecutar()).thenReturn(new ResumenDeEjecucion(3, 1, 1, 1));
        when(reintentos.ejecutar()).thenThrow(new IllegalStateException("falla de prueba"));

        ResumenDeTareaDeAvisos resumen = tarea.ejecutar();

        assertThat(resumen).isEqualTo(new ResumenDeTareaDeAvisos(3, 1, 1, 1, ResumenDeEjecucion.vacio()));
    }
}
