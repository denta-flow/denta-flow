package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.dominio.notificaciones.ResumenDeEjecucion;

/**
 * Respuesta de {@code POST /api/tareas/recordatorios} (C-22 design D6): las cuatro cantidades de los recordatorios
 * de C-18 en el primer nivel, como antes, y las de los segundos avisos en {@code reintentos}. Sin datos personales.
 */
public record ResumenDeTareaDeAvisos(int seleccionados, int enviados, int fallidos, int omitidos,
        ResumenDeEjecucion reintentos) {

    static ResumenDeTareaDeAvisos de(ResumenDeEjecucion recordatorios, ResumenDeEjecucion reintentos) {
        return new ResumenDeTareaDeAvisos(recordatorios.seleccionados(), recordatorios.enviados(),
                recordatorios.fallidos(), recordatorios.omitidos(), reintentos);
    }
}
