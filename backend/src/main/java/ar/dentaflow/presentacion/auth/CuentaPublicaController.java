package ar.dentaflow.presentacion.auth;

import ar.dentaflow.aplicacion.usuarios.ServicioDeRecuperacionDeContrasena;
import ar.dentaflow.aplicacion.usuarios.ServicioDeSolicitudesDeAcceso;
import ar.dentaflow.aplicacion.usuarios.ServicioDeVerificacionDeEmail;
import ar.dentaflow.dominio.usuarios.Rol;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Pedidos públicos de cuenta (C-29): recuperar y restablecer la contraseña, y solicitar acceso al panel; y
 * verificar el email (C-32). Responden un
 * mensaje genérico que no revela si el email existe (design D2) y tienen límite por origen (design D5).
 */
@RestController
@RequestMapping("/api/auth")
@Tag(name = "Autenticación", description = "Ingreso del personal con email y contraseña")
public class CuentaPublicaController {

    static final String MENSAJE_RECUPERACION =
            "Si el email corresponde a una cuenta activa, te enviamos un enlace para restablecer la contraseña.";
    static final String MENSAJE_RESTABLECIDA = "Listo: tu contraseña cambió. Ya podés ingresar con la nueva.";
    static final String MENSAJE_SOLICITUD =
            "Recibimos tu solicitud. Queda pendiente de aprobación por el administrador del consultorio.";

    static final String MENSAJE_VERIFICADO = "Listo: tu email quedó confirmado. Ya podés ingresar al panel.";

    private final ServicioDeRecuperacionDeContrasena recuperacion;
    private final ServicioDeSolicitudesDeAcceso solicitudes;
    private final ServicioDeVerificacionDeEmail verificacion;

    public CuentaPublicaController(ServicioDeRecuperacionDeContrasena recuperacion,
            ServicioDeSolicitudesDeAcceso solicitudes, ServicioDeVerificacionDeEmail verificacion) {
        this.recuperacion = recuperacion;
        this.solicitudes = solicitudes;
        this.verificacion = verificacion;
    }

    @PostMapping("/verificar-email")
    @Operation(summary = "Confirmar el email de un usuario del personal con el enlace recibido",
            description = "C-32: el enlace vence a las 24 horas y sirve una sola vez; sin verificar no se puede ingresar")
    @ApiResponse(responseCode = "200", description = "Email verificado")
    @ApiResponse(responseCode = "400", description = "Enlace inválido, vencido o usado, o sin token")
    @ApiResponse(responseCode = "429", description = "Demasiados pedidos desde el mismo origen; ver Retry-After")
    public ResponseEntity<MensajeRespuesta> verificarEmail(@Valid @RequestBody VerificacionDeEmailSolicitud pedido,
            HttpServletRequest request) {
        verificacion.verificar(pedido.token(), request.getRemoteAddr());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(new MensajeRespuesta(MENSAJE_VERIFICADO));
    }

    @PostMapping("/recuperar-contrasena")
    @Operation(summary = "Pedir el enlace para restablecer la contraseña",
            description = "Responde siempre lo mismo; si el email es de un usuario activo, envía un enlace de un solo "
                    + "uso que vence a los 60 minutos")
    @ApiResponse(responseCode = "200", description = "Mensaje genérico")
    @ApiResponse(responseCode = "400", description = "Email con formato inválido")
    @ApiResponse(responseCode = "429", description = "Demasiados pedidos desde el mismo origen; ver Retry-After")
    public ResponseEntity<MensajeRespuesta> recuperar(@Valid @RequestBody PedidoDeRecuperacion pedido,
            HttpServletRequest request) {
        recuperacion.pedir(pedido.email(), request.getRemoteAddr());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(new MensajeRespuesta(MENSAJE_RECUPERACION));
    }

    @PostMapping("/restablecer-contrasena")
    @Operation(summary = "Restablecer la contraseña con el enlace recibido",
            description = "Consume el token y cierra las sesiones abiertas antes del cambio")
    @ApiResponse(responseCode = "200", description = "Contraseña cambiada")
    @ApiResponse(responseCode = "400", description = "Enlace inválido, vencido o usado, o contraseña fuera de la política")
    public ResponseEntity<MensajeRespuesta> restablecer(@Valid @RequestBody RestablecimientoDeContrasena pedido) {
        recuperacion.restablecer(pedido.token(), pedido.contrasena());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(new MensajeRespuesta(MENSAJE_RESTABLECIDA));
    }

    @PostMapping("/solicitar-acceso")
    @Operation(summary = "Solicitar acceso al panel como recepción o profesional",
            description = "Queda pendiente hasta que el administrador la apruebe; la respuesta no revela si el email "
                    + "ya estaba en uso")
    @ApiResponse(responseCode = "202", description = "Mensaje genérico")
    @ApiResponse(responseCode = "400", description = "Datos inválidos o rol no permitido")
    @ApiResponse(responseCode = "429", description = "Demasiados pedidos desde el mismo origen; ver Retry-After")
    public ResponseEntity<MensajeRespuesta> solicitarAcceso(@Valid @RequestBody PedidoDeAcceso pedido,
            HttpServletRequest request) {
        solicitudes.solicitar(pedido.nombre(), pedido.email(), pedido.contrasena(), Rol.desdeCodigo(pedido.rol()),
                request.getRemoteAddr());
        return ResponseEntity.status(HttpStatus.ACCEPTED).cacheControl(CacheControl.noStore())
                .body(new MensajeRespuesta(MENSAJE_SOLICITUD));
    }
}
