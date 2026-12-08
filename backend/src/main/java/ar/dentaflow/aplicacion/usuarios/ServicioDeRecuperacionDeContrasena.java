package ar.dentaflow.aplicacion.usuarios;

import ar.dentaflow.aplicacion.notificaciones.EjecutorDeEmails;
import ar.dentaflow.aplicacion.notificaciones.PlantillaRecuperacionDeContrasena;
import ar.dentaflow.aplicacion.notificaciones.PropiedadesEnlaces;
import ar.dentaflow.dominio.comun.ValidacionDeDominioException;
import ar.dentaflow.dominio.notificaciones.EnviadorDeEmail;
import ar.dentaflow.dominio.notificaciones.MensajeEmail;
import ar.dentaflow.dominio.turnos.GeneradorDeTokens;
import ar.dentaflow.dominio.usuarios.CodificadorDeCredenciales;
import ar.dentaflow.dominio.usuarios.TokenDeRecuperacion;
import ar.dentaflow.dominio.usuarios.TokenDeRecuperacionRepositorio;
import ar.dentaflow.dominio.usuarios.Usuario;
import ar.dentaflow.dominio.usuarios.UsuarioRepositorio;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import java.util.concurrent.RejectedExecutionException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Recuperación de la contraseña del personal (C-29, design D1–D3; spec recuperacion-contrasena).
 *
 * <p>El pedido responde siempre igual: solo si el email es de un usuario activo genera un token, deja sin efecto los
 * anteriores y manda el enlace después del commit, en los hilos de email, así ni la respuesta ni su tiempo dependen
 * de que el email exista. El restablecimiento aplica la política de contraseñas del alta, consume el token y registra
 * el cambio de credencial, que invalida las sesiones abiertas antes. Los logs solo llevan el id del usuario.
 */
@Service
public class ServicioDeRecuperacionDeContrasena {

    private static final Logger LOG = LoggerFactory.getLogger(ServicioDeRecuperacionDeContrasena.class);

    private final UsuarioRepositorio usuarios;
    private final TokenDeRecuperacionRepositorio tokens;
    private final GeneradorDeTokens generador;
    private final CodificadorDeCredenciales codificador;
    private final EnviadorDeEmail enviador;
    private final PlantillaRecuperacionDeContrasena plantilla;
    private final EjecutorDeEmails ejecutor;
    private final PropiedadesEnlaces enlaces;
    private final LimitadorDePedidosDeCuenta limitador;
    private final Clock reloj;

    public ServicioDeRecuperacionDeContrasena(UsuarioRepositorio usuarios, TokenDeRecuperacionRepositorio tokens,
            GeneradorDeTokens generador, CodificadorDeCredenciales codificador, EnviadorDeEmail enviador,
            PlantillaRecuperacionDeContrasena plantilla, EjecutorDeEmails ejecutor, PropiedadesEnlaces enlaces,
            LimitadorDePedidosDeCuenta limitador, Clock reloj) {
        this.usuarios = usuarios;
        this.tokens = tokens;
        this.generador = generador;
        this.codificador = codificador;
        this.enviador = enviador;
        this.plantilla = plantilla;
        this.ejecutor = ejecutor;
        this.enlaces = enlaces;
        this.limitador = limitador;
        this.reloj = reloj;
    }

    /** Pide el enlace. No informa si el email existe: el llamador responde siempre el mismo mensaje. */
    @Transactional
    public void pedir(String email, String origen) {
        limitador.registrarPedido(LimitadorDePedidosDeCuenta.Accion.RECUPERAR_CONTRASENA, origen);
        Optional<Usuario> usuario = usuarios.buscarPorEmail(Usuario.normalizarEmail(email)).filter(Usuario::isActivo);
        if (usuario.isEmpty()) {
            return;
        }
        Instant ahora = reloj.instant();
        Usuario destinatario = usuario.get();
        tokens.vigentesDe(destinatario.getId(), ahora).forEach(anterior -> {
            anterior.invalidar(ahora);
            tokens.guardar(anterior);
        });
        String token = generador.nuevoToken();
        tokens.guardar(TokenDeRecuperacion.nuevo(destinatario.getId(), TokenDeRecuperacion.hashDe(token), ahora));
        String enlace = enlaces.restablecerContrasena(token);
        enviarDespuesDelCommit(destinatario.getId(), plantilla.armar(destinatario.getEmail(), enlace));
    }

    /** Restablece la contraseña con un token vigente; cualquier token que no sirve falla con el mismo mensaje. */
    @Transactional
    public void restablecer(String token, String contrasenaNueva) {
        ServicioDeUsuarios.validarContrasena(contrasenaNueva);
        Instant ahora = reloj.instant();
        TokenDeRecuperacion recuperacion = tokens.buscarPorHashParaUsar(TokenDeRecuperacion.hashDe(token))
                .orElseThrow(() -> new ValidacionDeDominioException(TokenDeRecuperacion.ENLACE_INVALIDO));
        Usuario usuario = usuarios.buscarPorId(recuperacion.getUsuarioId())
                .filter(Usuario::isActivo)
                .orElseThrow(() -> new ValidacionDeDominioException(TokenDeRecuperacion.ENLACE_INVALIDO));
        recuperacion.usar(ahora);
        tokens.guardar(recuperacion);
        usuario.cambiarCredencial(codificador.codificar(contrasenaNueva), ahora);
        // C-32 (design D8): usar el enlace de recuperación prueba que la casilla es suya.
        usuario.marcarEmailVerificado(ahora);
        usuarios.guardar(usuario);
        LOG.info("usuario={}: contraseña restablecida con un enlace de recuperación", usuario.getId());
    }

    private void enviarDespuesDelCommit(long usuarioId, MensajeEmail mensaje) {
        Runnable tarea = () -> entregar(usuarioId, mensaje);
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    programar(usuarioId, tarea);
                }
            });
            return;
        }
        programar(usuarioId, tarea);
    }

    private void programar(long usuarioId, Runnable tarea) {
        try {
            ejecutor.ejecutar(tarea);
        } catch (RejectedExecutionException e) {
            LOG.warn("usuario={}: cola de envío llena, no se pudo enviar el enlace de recuperación", usuarioId);
        }
    }

    private void entregar(long usuarioId, MensajeEmail mensaje) {
        try {
            enviador.enviar(mensaje);
            LOG.info("usuario={}: enlace de recuperación enviado", usuarioId);
        } catch (RuntimeException e) {
            LOG.warn("usuario={}: falló el envío del enlace de recuperación ({})", usuarioId,
                    e.getClass().getSimpleName());
        }
    }
}
