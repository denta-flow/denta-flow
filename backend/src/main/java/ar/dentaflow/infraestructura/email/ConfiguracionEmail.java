package ar.dentaflow.infraestructura.email;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.mail.javamail.JavaMailSender;

/**
 * Elige el canal de salida de los emails según {@code APP_MAIL_MODO} (C-14, design D4 y D7): el simulado por defecto
 * (también con {@code consola}, C-30 design D1), o el SMTP. En modo SMTP valida toda la configuración al arrancar
 * (C-30, design D2): los errores nombran las variables y nunca muestran sus valores, y el log de arranque enmascara
 * el usuario y omite la contraseña.
 */
@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties(PropiedadesEmail.class)
public class ConfiguracionEmail {

    private static final Logger LOG = LoggerFactory.getLogger(ConfiguracionEmail.class);

    @Bean
    @ConditionalOnExpression("!'${app.mail.modo:simulado}'.trim().equalsIgnoreCase('smtp')")
    EnviadorDeEmailSimulado enviadorDeEmailSimulado() {
        return new EnviadorDeEmailSimulado();
    }

    @Bean
    @ConditionalOnProperty(name = "app.mail.modo", havingValue = "smtp")
    EnviadorDeEmailSmtp enviadorDeEmailSmtp(ObjectProvider<JavaMailSender> sender, PropiedadesEmail propiedades,
            Environment entorno) {
        String host = entorno.getProperty("spring.mail.host");
        String puerto = entorno.getProperty("spring.mail.port");
        String usuario = entorno.getProperty("spring.mail.username");
        ValidadorDeConfiguracionSmtp.validar(host, puerto, usuario, entorno.getProperty("spring.mail.password"),
                propiedades.from());
        JavaMailSender disponible = sender.getIfAvailable();
        if (disponible == null) {
            throw new IllegalStateException("Con APP_MAIL_MODO=smtp hace falta el servidor de correo: definí "
                    + "SPRING_MAIL_HOST (y SPRING_MAIL_PORT, SPRING_MAIL_USERNAME y SPRING_MAIL_PASSWORD)");
        }
        LOG.info("Email por SMTP: servidor={}:{}, usuario={}, remitente={} <{}>", host.strip(), puerto.strip(),
                ValidadorDeConfiguracionSmtp.usuarioEnmascarado(usuario), propiedades.nombreRemitente(),
                propiedades.from());
        return new EnviadorDeEmailSmtp(disponible, propiedades);
    }
}
