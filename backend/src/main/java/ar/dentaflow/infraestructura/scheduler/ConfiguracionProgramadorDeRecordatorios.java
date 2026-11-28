package ar.dentaflow.infraestructura.scheduler;

import ar.dentaflow.aplicacion.notificaciones.EnviarRecordatorios;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Programador local de recordatorios (C-18, design D8), solo con {@code app.recordatorios.programador-habilitado=true}
 * (perfil {@code dev}). En despliegue queda apagado: Render suspende el proceso y lo dispara el cron externo.
 */
@Configuration(proxyBeanMethods = false)
@ConditionalOnProperty(name = "app.recordatorios.programador-habilitado", havingValue = "true")
@EnableScheduling
public class ConfiguracionProgramadorDeRecordatorios {

    @Bean
    ProgramadorDeRecordatorios programadorDeRecordatorios(EnviarRecordatorios enviarRecordatorios) {
        return new ProgramadorDeRecordatorios(enviarRecordatorios);
    }
}
