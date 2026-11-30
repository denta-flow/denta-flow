package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.dominio.notificaciones.ResumenDeEjecucion;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * La tarea programada de avisos por email (C-22 design D6): primero los recordatorios de C-18 y después los
 * segundos avisos de C-22. La usan el cron externo y el programador local. Una falla inesperada de los segundos
 * avisos se registra solo con su tipo y no afecta a los recordatorios, que ya quedaron registrados uno por uno.
 */
@Service
public class EjecutarAvisosProgramados {

    private static final Logger LOG = LoggerFactory.getLogger(EjecutarAvisosProgramados.class);

    private final EnviarRecordatorios recordatorios;
    private final EnviarReintentosDeConfirmacion reintentos;

    public EjecutarAvisosProgramados(EnviarRecordatorios recordatorios, EnviarReintentosDeConfirmacion reintentos) {
        this.recordatorios = recordatorios;
        this.reintentos = reintentos;
    }

    public ResumenDeTareaDeAvisos ejecutar() {
        ResumenDeEjecucion deRecordatorios = recordatorios.ejecutar();
        ResumenDeEjecucion deReintentos;
        try {
            deReintentos = reintentos.ejecutar();
        } catch (RuntimeException e) {
            LOG.error("reintentos: la ejecución falló ({})", e.getClass().getSimpleName());
            deReintentos = ResumenDeEjecucion.vacio();
        }
        return ResumenDeTareaDeAvisos.de(deRecordatorios, deReintentos);
    }
}
