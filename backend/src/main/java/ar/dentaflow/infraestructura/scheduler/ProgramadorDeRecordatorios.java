package ar.dentaflow.infraestructura.scheduler;

import ar.dentaflow.aplicacion.notificaciones.EjecutarAvisosProgramados;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;

/**
 * Dispara los recordatorios y los segundos avisos cada 15 minutos dentro del proceso (C-18 design D8, C-22
 * design D6). Lo registra
 * {@link ConfiguracionProgramadorDeRecordatorios}; no es un {@code @Component} para que no exista fuera de
 * {@code dev}. Una falla se registra solo con su tipo (sin datos personales) y la ejecución siguiente vuelve a probar.
 */
public class ProgramadorDeRecordatorios {

    private static final Logger LOG = LoggerFactory.getLogger(ProgramadorDeRecordatorios.class);

    private final EjecutarAvisosProgramados avisos;

    public ProgramadorDeRecordatorios(EjecutarAvisosProgramados avisos) {
        this.avisos = avisos;
    }

    @Scheduled(fixedDelayString = "PT15M", initialDelayString = "PT1M")
    public void ejecutar() {
        try {
            avisos.ejecutar();
        } catch (RuntimeException e) {
            LOG.error("recordatorios: la ejecución programada falló ({})", e.getClass().getSimpleName());
        }
    }
}
