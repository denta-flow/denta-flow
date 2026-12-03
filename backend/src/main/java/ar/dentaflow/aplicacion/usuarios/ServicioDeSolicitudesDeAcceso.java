package ar.dentaflow.aplicacion.usuarios;

import ar.dentaflow.dominio.comun.ConflictoException;
import ar.dentaflow.dominio.comun.RecursoNoEncontradoException;
import ar.dentaflow.dominio.comun.ValidacionDeDominioException;
import ar.dentaflow.dominio.usuarios.CodificadorDeCredenciales;
import ar.dentaflow.dominio.usuarios.Rol;
import ar.dentaflow.dominio.usuarios.SolicitudDeAcceso;
import ar.dentaflow.dominio.usuarios.SolicitudDeAccesoRepositorio;
import ar.dentaflow.dominio.usuarios.UsuarioRepositorio;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Solicitudes de acceso del personal (C-29, design D2, D4 y D5; spec solicitud-acceso-personal).
 *
 * <p>La solicitud pública responde siempre igual: si el email ya es de un usuario o ya tiene una solicitud pendiente,
 * se descarta sin decirlo. La contraseña se codifica siempre antes de decidir, para que el tiempo de respuesta no
 * delate qué emails existen. Solo el administrador aprueba (y ahí se crea el usuario con las reglas del alta) o
 * rechaza. Los logs llevan solo ids.
 */
@Service
public class ServicioDeSolicitudesDeAcceso {

    private static final Logger LOG = LoggerFactory.getLogger(ServicioDeSolicitudesDeAcceso.class);
    private static final String NO_ENCONTRADA = "No existe la solicitud";

    private final SolicitudDeAccesoRepositorio solicitudes;
    private final UsuarioRepositorio usuarios;
    private final ServicioDeUsuarios servicioDeUsuarios;
    private final CodificadorDeCredenciales codificador;
    private final LimitadorDePedidosDeCuenta limitador;
    private final Clock reloj;

    public ServicioDeSolicitudesDeAcceso(SolicitudDeAccesoRepositorio solicitudes, UsuarioRepositorio usuarios,
            ServicioDeUsuarios servicioDeUsuarios, CodificadorDeCredenciales codificador,
            LimitadorDePedidosDeCuenta limitador, Clock reloj) {
        this.solicitudes = solicitudes;
        this.usuarios = usuarios;
        this.servicioDeUsuarios = servicioDeUsuarios;
        this.codificador = codificador;
        this.limitador = limitador;
        this.reloj = reloj;
    }

    /** Registra una solicitud pendiente; no informa si el email ya estaba en uso. */
    @Transactional
    public void solicitar(String nombre, String email, String contrasena, Rol rol, String origen) {
        limitador.registrarPedido(LimitadorDePedidosDeCuenta.Accion.SOLICITAR_ACCESO, origen);
        ServicioDeUsuarios.validarContrasena(contrasena);
        String hash = codificador.codificar(contrasena);
        SolicitudDeAcceso solicitud = SolicitudDeAcceso.nueva(nombre, email, hash, rol, reloj.instant());
        String normalizado = solicitud.getEmail();
        if (usuarios.buscarPorEmail(normalizado).isPresent() || solicitudes.existePendienteConEmail(normalizado)) {
            return;
        }
        SolicitudDeAcceso guardada = solicitudes.guardar(solicitud);
        LOG.info("solicitud={}: nueva solicitud de acceso pendiente", guardada.getId());
    }

    @Transactional(readOnly = true)
    public List<SolicitudDeAcceso> pendientes() {
        return solicitudes.pendientes();
    }

    /**
     * Aprueba la solicitud y crea el usuario con la contraseña que eligió quien la pidió. El administrador confirma el
     * rol (recepción o profesional) y, si es profesional, el profesional a vincular.
     */
    @Transactional
    public UsuarioDetalle aprobar(Long administradorId, Long id, Rol rol, Long profesionalId) {
        if (rol != Rol.RECEPCION && rol != Rol.PROFESIONAL) {
            throw new ValidacionDeDominioException("Solo se puede aprobar como recepción o profesional");
        }
        SolicitudDeAcceso solicitud = buscar(id);
        if (!solicitud.estaPendiente()) {
            throw new ConflictoException(SolicitudDeAcceso.YA_RESUELTA);
        }
        // Primero el alta, que valida email y vínculo sin tocar la solicitud: si falla, queda pendiente.
        UsuarioDetalle creado = servicioDeUsuarios.crearConCredencial(solicitud.getEmail(),
                solicitud.getCredencialHash(), rol, profesionalId);
        Instant ahora = reloj.instant();
        solicitud.aprobar(administradorId, ahora);
        solicitudes.guardar(solicitud);
        LOG.info("solicitud={}: aprobada por usuario={}, usuario creado={}", id, administradorId,
                creado.usuario().getId());
        return creado;
    }

    @Transactional
    public void rechazar(Long administradorId, Long id) {
        SolicitudDeAcceso solicitud = buscar(id);
        solicitud.rechazar(administradorId, reloj.instant());
        solicitudes.guardar(solicitud);
        LOG.info("solicitud={}: rechazada por usuario={}", id, administradorId);
    }

    private SolicitudDeAcceso buscar(Long id) {
        return solicitudes.buscarPorIdParaResolver(id).orElseThrow(() -> new RecursoNoEncontradoException(NO_ENCONTRADA));
    }
}
