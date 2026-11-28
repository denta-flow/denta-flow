package ar.dentaflow.infraestructura.scheduler;

import ar.dentaflow.aplicacion.notificaciones.EnviarRecordatorios;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;

/**
 * Dispara los recordatorios cada 15 minutos dentro del proceso (C-18, design D8). Lo registra
 * {@link ConfiguracionProgramadorDeRecordatorios}; no es un {@code @Component} para que no exista fuera de
 * {@code dev}. Una falla se registra solo con su tipo (sin datos personales) y la ejecución siguiente vuelve a probar.
 */
public class ProgramadorDeRecordatorios {

    private static final Logger LOG = LoggerFactory.getLogger(ProgramadorDeRecordatorios.class);

    private final EnviarRecordatorios enviarRecordatorios;

    public ProgramadorDeRecordatorios(EnviarRecordatorios enviarRecordatorios) {
        this.enviarRecordatorios = enviarRecordatorios;
    }

    @Scheduled(fixedDelayString = "PT15M", initialDelayString = "PT1M")
    public void ejecutar() {
        try {
            enviarRecordatorios.ejecutar();
        } catch (RuntimeException e) {
            LOG.error("recordatorios: la ejecución programada falló ({})", e.getClass().getSimpleName());
        }
    }
}
