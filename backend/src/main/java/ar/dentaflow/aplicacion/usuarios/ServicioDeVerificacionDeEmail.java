package ar.dentaflow.aplicacion.usuarios;

import ar.dentaflow.aplicacion.notificaciones.EjecutorDeEmails;
import ar.dentaflow.aplicacion.notificaciones.PlantillaVerificacionDeEmail;
import ar.dentaflow.aplicacion.notificaciones.PropiedadesEnlaces;
import ar.dentaflow.dominio.comun.ConflictoException;
import ar.dentaflow.dominio.comun.RecursoNoEncontradoException;
import ar.dentaflow.dominio.comun.ValidacionDeDominioException;
import ar.dentaflow.dominio.notificaciones.EnviadorDeEmail;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import ar.dentaflow.dominio.turnos.GeneradorDeTokens;
import ar.dentaflow.dominio.usuarios.HuellaDeToken;
import ar.dentaflow.dominio.usuarios.Usuario;
import ar.dentaflow.dominio.usuarios.UsuarioRepositorio;
import java.time.Clock;
import java.util.concurrent.RejectedExecutionException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Verificación del email de los usuarios del personal (C-32, design D4; spec verificacion-email-personal).
 *
 * <p>Emite un token de 256 bits, guarda solo su hash en el usuario y manda el enlace después del commit, en los hilos
 * de email: una falla del SMTP no deshace el alta ni el cambio, y el administrador puede reenviarlo. La verificación
 * responde lo mismo ante un token inexistente, vencido o usado. Los logs solo llevan el id del usuario.
 */
@Service
public class ServicioDeVerificacionDeEmail {

    private static final Logger LOG = LoggerFactory.getLogger(ServicioDeVerificacionDeEmail.class);

    private final UsuarioRepositorio usuarios;
    private final GeneradorDeTokens generador;
    private final EnviadorDeEmail enviador;
    private final PlantillaVerificacionDeEmail plantilla;
    private final EjecutorDeEmails ejecutor;
    private final PropiedadesEnlaces enlaces;
    private final LimitadorDePedidosDeCuenta limitador;
    private final Clock reloj;

    public ServicioDeVerificacionDeEmail(UsuarioRepositorio usuarios, GeneradorDeTokens generador,
            EnviadorDeEmail enviador, PlantillaVerificacionDeEmail plantilla, EjecutorDeEmails ejecutor,
            PropiedadesEnlaces enlaces, LimitadorDePedidosDeCuenta limitador, Clock reloj) {
        this.usuarios = usuarios;
        this.generador = generador;
        this.enviador = enviador;
        this.plantilla = plantilla;
        this.ejecutor = ejecutor;
        this.enlaces = enlaces;
        this.limitador = limitador;
        this.reloj = reloj;
    }

    /**
     * Genera un token nuevo, deja al usuario pendiente con su hash y programa el correo después del commit. Lo llama
     * quien da de alta o cambia el email, dentro de su transacción; el llamador guarda el usuario.
     */
    public void emitir(Usuario usuario) {
        String token = generador.nuevoToken();
        usuario.pedirVerificacion(HuellaDeToken.de(token), reloj.instant());
        programarCorreo(usuario, token);
    }

    /**
     * Para un cambio de email: genera el token, aplica el cambio en el dominio y, si cambió, programa el correo al
     * email nuevo. Devuelve si el email cambió.
     */
    public boolean cambiarEmail(Usuario usuario, String nuevoEmail) {
        String token = generador.nuevoToken();
        boolean cambio = usuario.cambiarEmail(nuevoEmail, HuellaDeToken.de(token), reloj.instant());
        if (cambio) {
            programarCorreo(usuario, token);
        }
        return cambio;
    }

    /** Verifica el email con el token del enlace; cualquier token que no sirve falla con el mismo mensaje. */
    @Transactional
    public void verificar(String token, String origen) {
        limitador.registrarPedido(LimitadorDePedidosDeCuenta.Accion.VERIFICAR_EMAIL, origen);
        Usuario usuario = usuarios.buscarPorTokenDeVerificacion(HuellaDeToken.de(token))
                .orElseThrow(() -> new ValidacionDeDominioException(Usuario.ENLACE_DE_VERIFICACION_INVALIDO));
        usuario.verificarEmail(reloj.instant());
        usuarios.guardar(usuario);
        LOG.info("usuario={}: email verificado", usuario.getId());
    }

    /** Reenvío por el administrador: 404 si no existe, 409 si ya está verificado; si no, emite un enlace nuevo. */
    @Transactional
    public void reenviar(Long id) {
        Usuario usuario = usuarios.buscarPorId(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el usuario " + id));
        if (usuario.isEmailVerificado()) {
            throw new ConflictoException("El email de este usuario ya está verificado");
        }
        emitir(usuario);
        usuarios.guardar(usuario);
        LOG.info("usuario={}: verificación de email reenviada", usuario.getId());
    }

    private void programarCorreo(Usuario usuario, String token) {
        MensajeEmail mensaje = plantilla.armar(usuario.getEmail(), enlaces.verificarEmail(token));
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    programar(usuario.getId(), mensaje);
                }
            });
            return;
        }
        programar(usuario.getId(), mensaje);
    }

    private void programar(Long usuarioId, MensajeEmail mensaje) {
        try {
            ejecutor.ejecutar(() -> entregar(usuarioId, mensaje));
        } catch (RejectedExecutionException e) {
            LOG.warn("usuario={}: cola de envío llena, no se pudo enviar el correo de verificación", usuarioId);
        }
    }

    private void entregar(Long usuarioId, MensajeEmail mensaje) {
        try {
            enviador.enviar(mensaje);
            LOG.info("usuario={}: correo de verificación enviado", usuarioId);
        } catch (RuntimeException e) {
            LOG.warn("usuario={}: falló el envío del correo de verificación ({})", usuarioId,
                    e.getClass().getSimpleName());
        }
    }
}
