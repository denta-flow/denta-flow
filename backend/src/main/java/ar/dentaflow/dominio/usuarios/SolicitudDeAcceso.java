package ar.dentaflow.dominio.usuarios;

import ar.dentaflow.dominio.comun.ConflictoException;
import ar.dentaflow.dominio.comun.ValidacionDeDominioException;
import ar.dentaflow.dominio.comun.ValidacionesDeTexto;
import java.time.Instant;
import java.util.Objects;

/**
 * Pedido de acceso de una persona nueva del equipo (C-29, design D4; spec solicitud-acceso-personal). Guarda el hash
 * de la contraseña elegida, nunca la contraseña, y el rol pedido (recepción o profesional). No es un usuario: el
 * administrador la aprueba, y recién ahí se crea el usuario con las reglas del alta (C-04), o la rechaza.
 */
public class SolicitudDeAcceso {

    public static final int NOMBRE_MAXIMO = 120;
    public static final String YA_RESUELTA = "La solicitud ya fue resuelta";

    private Long id;
    private String nombre;
    private String email;
    private String credencialHash;
    private Rol rolSolicitado;
    private EstadoSolicitudDeAcceso estado;
    private Instant creadaEn;
    private Instant resueltaEn;
    private Long resueltaPor;

    protected SolicitudDeAcceso() {
    }

    private SolicitudDeAcceso(String nombre, String email, String credencialHash, Rol rol, Instant ahora) {
        this.nombre = ValidacionesDeTexto.obligatorio(nombre, "nombre", NOMBRE_MAXIMO);
        this.email = Usuario.normalizarEmail(email);
        if (credencialHash == null || credencialHash.isBlank()) {
            throw new ValidacionDeDominioException("La credencial de la solicitud es obligatoria");
        }
        this.credencialHash = credencialHash;
        if (rol != Rol.RECEPCION && rol != Rol.PROFESIONAL) {
            throw new ValidacionDeDominioException("Solo se puede pedir acceso como recepción o profesional");
        }
        this.rolSolicitado = rol;
        this.estado = EstadoSolicitudDeAcceso.PENDIENTE;
        this.creadaEn = Objects.requireNonNull(ahora, "ahora");
    }

    public static SolicitudDeAcceso nueva(String nombre, String email, String credencialHash, Rol rol, Instant ahora) {
        return new SolicitudDeAcceso(nombre, email, credencialHash, rol, ahora);
    }

    public void aprobar(Long administradorId, Instant ahora) {
        resolver(EstadoSolicitudDeAcceso.APROBADA, administradorId, ahora);
    }

    public void rechazar(Long administradorId, Instant ahora) {
        resolver(EstadoSolicitudDeAcceso.RECHAZADA, administradorId, ahora);
    }

    public boolean estaPendiente() {
        return estado == EstadoSolicitudDeAcceso.PENDIENTE;
    }

    private void resolver(EstadoSolicitudDeAcceso nuevo, Long administradorId, Instant ahora) {
        if (!estaPendiente()) {
            throw new ConflictoException(YA_RESUELTA);
        }
        this.estado = nuevo;
        this.resueltaPor = administradorId;
        this.resueltaEn = ahora;
    }

    public Long getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }

    public String getEmail() {
        return email;
    }

    public String getCredencialHash() {
        return credencialHash;
    }

    public Rol getRolSolicitado() {
        return rolSolicitado;
    }

    public EstadoSolicitudDeAcceso getEstado() {
        return estado;
    }

    public Instant getCreadaEn() {
        return creadaEn;
    }

    public Instant getResueltaEn() {
        return resueltaEn;
    }

    public Long getResueltaPor() {
        return resueltaPor;
    }

    /** Sin nombre, email ni credencial: datos personales (Ley 25.326). */
    @Override
    public String toString() {
        return "SolicitudDeAcceso[id=" + id + ", estado=" + estado + "]";
    }
}
