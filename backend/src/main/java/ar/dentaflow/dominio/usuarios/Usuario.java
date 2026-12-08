package ar.dentaflow.dominio.usuarios;

import ar.dentaflow.dominio.comun.ValidacionDeDominioException;
import ar.dentaflow.dominio.comun.ValidacionesDeTexto;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Persona del consultorio que ingresa al panel interno (US-003). Tiene un solo rol (PA-09); con el rol
 * {@code profesional} se vincula a exactamente un profesional, y con los otros roles a ninguno. Solo
 * conoce el hash de su credencial, nunca la contraseña. Se desactiva en lugar de borrarse.
 */
public class Usuario {

    public static final int EMAIL_MAXIMO = 254;

    /** C-32 (design D3): el enlace de verificación vale 24 horas desde que se emite. */
    public static final Duration VIGENCIA_VERIFICACION = Duration.ofHours(24);

    /** Mensaje único para todo enlace de verificación que no sirve, sin distinguir el motivo. */
    public static final String ENLACE_DE_VERIFICACION_INVALIDO =
            "El enlace de verificación no es válido o venció. Pedile al administrador que te lo reenvíe.";

    private static final Pattern FORMATO_EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s.]+(\\.[^@\\s.]+)+$");

    private Long id;
    private String email;
    private String credencialHash;
    private Rol rol;
    private Long profesionalId;
    private boolean activo;
    /** C-29 (design D3): último cambio de credencial, en segundos; los tokens anteriores dejan de valer. */
    private Instant credencialCambiadaEn;
    /** C-32: si el usuario confirmó su email. Solo los verificados pueden ingresar. */
    private boolean emailVerificado;
    /** C-32 (design D2): hash SHA-256 del token del enlace de verificación pendiente, nunca el token. */
    private String tokenVerificacionHash;
    private Instant tokenVerificacionExpiraEn;

    protected Usuario() {
    }

    private Usuario(String email, String credencialHash, Rol rol, Long profesionalId) {
        this.email = normalizarEmail(email);
        this.credencialHash = validarHash(credencialHash);
        validarVinculo(rol, profesionalId);
        this.rol = rol;
        this.profesionalId = profesionalId;
        this.activo = true;
    }

    /** Crea un usuario activo con el email pendiente de verificación (C-32). */
    public static Usuario nuevo(String email, String credencialHash, Rol rol, Long profesionalId) {
        return new Usuario(email, credencialHash, rol, profesionalId);
    }

    /** Crea un usuario activo con el email ya verificado. Solo para los seeds (C-32, design D7). */
    public static Usuario nuevoVerificado(String email, String credencialHash, Rol rol, Long profesionalId) {
        Usuario usuario = new Usuario(email, credencialHash, rol, profesionalId);
        usuario.emailVerificado = true;
        return usuario;
    }

    /**
     * Normaliza un email como se guarda y se busca: sin espacios en los extremos y en minúsculas. Falla
     * si está vacío, es demasiado largo o no tiene formato de email.
     */
    public static String normalizarEmail(String email) {
        String valido = ValidacionesDeTexto.obligatorio(email, "email", EMAIL_MAXIMO).toLowerCase(Locale.ROOT);
        if (!FORMATO_EMAIL.matcher(valido).matches()) {
            throw new ValidacionDeDominioException("El email no tiene un formato válido");
        }
        return valido;
    }

    /** Cambia el rol y el profesional vinculado con las mismas reglas del alta; si falla no cambia nada. */
    public void cambiarRol(Rol rol, Long profesionalId) {
        validarVinculo(rol, profesionalId);
        this.rol = rol;
        this.profesionalId = profesionalId;
    }

    /**
     * Reemplaza el hash de la credencial (blanqueo o restablecimiento) y registra el instante, truncado a segundos
     * como el {@code iat} del JWT, para invalidar las sesiones abiertas antes (C-29, design D3). Si falla no cambia nada.
     */
    public void cambiarCredencial(String credencialHash, Instant ahora) {
        this.credencialHash = validarHash(credencialHash);
        this.credencialCambiadaEn = ahora.truncatedTo(ChronoUnit.SECONDS);
    }

    /** Un token de acceso vale si se emitió en el mismo segundo del último cambio de credencial o después. */
    public boolean aceptaTokenEmitidoEn(Instant emitidoEn) {
        if (emitidoEn == null) {
            return false;
        }
        return credencialCambiadaEn == null || !emitidoEn.isBefore(credencialCambiadaEn);
    }

    /**
     * Deja el email pendiente con un token nuevo que vence en {@link #VIGENCIA_VERIFICACION}. Reemplaza el anterior:
     * solo vale el último enlace enviado.
     */
    public void pedirVerificacion(String tokenHash, Instant ahora) {
        if (tokenHash == null || tokenHash.isBlank()) {
            throw new IllegalArgumentException("El hash del token de verificación es obligatorio");
        }
        this.emailVerificado = false;
        this.tokenVerificacionHash = tokenHash;
        this.tokenVerificacionExpiraEn = ahora.plus(VIGENCIA_VERIFICACION);
    }

    /** Verifica el email con el token pendiente; falla con {@link #ENLACE_DE_VERIFICACION_INVALIDO} si no está vigente. */
    public void verificarEmail(Instant ahora) {
        if (tokenVerificacionHash == null || tokenVerificacionExpiraEn == null
                || !ahora.isBefore(tokenVerificacionExpiraEn)) {
            throw new ValidacionDeDominioException(ENLACE_DE_VERIFICACION_INVALIDO);
        }
        marcarEmailVerificado(ahora);
    }

    /** Marca el email como verificado sin token (recuperación de contraseña, design D8) y borra el pendiente. */
    public void marcarEmailVerificado(Instant ahora) {
        this.emailVerificado = true;
        this.tokenVerificacionHash = null;
        this.tokenVerificacionExpiraEn = null;
    }

    /**
     * Cambia el email. Si normalizado es el mismo no hace nada y devuelve {@code false}. Si cambia, lo deja pendiente
     * con el token nuevo e invalida las sesiones abiertas (mecanismo de C-29). Si falla no cambia nada.
     */
    public boolean cambiarEmail(String nuevoEmail, String tokenHash, Instant ahora) {
        String normalizado = normalizarEmail(nuevoEmail);
        if (normalizado.equals(email)) {
            return false;
        }
        pedirVerificacion(tokenHash, ahora);
        this.email = normalizado;
        this.credencialCambiadaEn = ahora.truncatedTo(ChronoUnit.SECONDS);
        return true;
    }

    /** Solo ingresa un usuario activo y con el email verificado. */
    public boolean puedeIngresar() {
        return activo && emailVerificado;
    }

    public void desactivar() {
        this.activo = false;
    }

    public void activar() {
        this.activo = true;
    }

    private static String validarHash(String hash) {
        if (hash == null || hash.isBlank()) {
            throw new ValidacionDeDominioException("La credencial del usuario es obligatoria");
        }
        return hash;
    }

    private static void validarVinculo(Rol rol, Long profesionalId) {
        if (rol == null) {
            throw new ValidacionDeDominioException("El rol es obligatorio");
        }
        if (rol == Rol.PROFESIONAL && profesionalId == null) {
            throw new ValidacionDeDominioException("El rol profesional requiere un profesional vinculado");
        }
        if (rol != Rol.PROFESIONAL && profesionalId != null) {
            throw new ValidacionDeDominioException("Solo el rol profesional se vincula a un profesional");
        }
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getCredencialHash() {
        return credencialHash;
    }

    public Rol getRol() {
        return rol;
    }

    public Long getProfesionalId() {
        return profesionalId;
    }

    public boolean isActivo() {
        return activo;
    }

    public Instant getCredencialCambiadaEn() {
        return credencialCambiadaEn;
    }

    public boolean isEmailVerificado() {
        return emailVerificado;
    }

    public String getTokenVerificacionHash() {
        return tokenVerificacionHash;
    }

    public Instant getTokenVerificacionExpiraEn() {
        return tokenVerificacionExpiraEn;
    }

    @Override
    public boolean equals(Object otro) {
        if (this == otro) {
            return true;
        }
        return otro instanceof Usuario that && id != null && id.equals(that.getId());
    }

    @Override
    public int hashCode() {
        return Usuario.class.hashCode();
    }

    /** Sin la credencial, para que nunca termine en un log. */
    @Override
    public String toString() {
        return "Usuario[id=" + id + ", rol=" + rol + ", activo=" + activo + ", emailVerificado=" + emailVerificado + "]";
    }
}
