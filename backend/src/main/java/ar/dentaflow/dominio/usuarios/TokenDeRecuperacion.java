package ar.dentaflow.dominio.usuarios;

import ar.dentaflow.dominio.comun.ValidacionDeDominioException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Objects;

/**
 * Token de un solo uso para restablecer la contraseña (C-29, design D1; spec recuperacion-contrasena). Solo conoce el
 * hash SHA-256 del token que viaja en el enlace, nunca el token: con 256 bits aleatorios un hash rápido alcanza y
 * permite buscarlo por índice. Vence a los {@link #VIGENCIA} y se marca como usado al restablecer.
 */
public class TokenDeRecuperacion {

    public static final Duration VIGENCIA = Duration.ofMinutes(60);

    /** Mensaje único para todo token que no sirve, sin distinguir el motivo. */
    public static final String ENLACE_INVALIDO = "El enlace no es válido o venció. Pedí uno nuevo.";

    private Long id;
    private Long usuarioId;
    private String tokenHash;
    private Instant expiraEn;
    private Instant usadoEn;
    private Instant creadoEn;

    protected TokenDeRecuperacion() {
    }

    private TokenDeRecuperacion(Long usuarioId, String tokenHash, Instant ahora) {
        this.usuarioId = Objects.requireNonNull(usuarioId, "usuarioId");
        this.tokenHash = Objects.requireNonNull(tokenHash, "tokenHash");
        this.creadoEn = Objects.requireNonNull(ahora, "ahora");
        this.expiraEn = ahora.plus(VIGENCIA);
    }

    public static TokenDeRecuperacion nuevo(Long usuarioId, String tokenHash, Instant ahora) {
        return new TokenDeRecuperacion(usuarioId, tokenHash, ahora);
    }

    /** SHA-256 en hexadecimal (64 caracteres) del token que viaja en el enlace. */
    public static String hashDe(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 no está disponible", e);
        }
    }

    public boolean vigente(Instant ahora) {
        return usadoEn == null && ahora.isBefore(expiraEn);
    }

    /** Lo consume al restablecer la contraseña; falla con {@link #ENLACE_INVALIDO} si ya no está vigente. */
    public void usar(Instant ahora) {
        if (!vigente(ahora)) {
            throw new ValidacionDeDominioException(ENLACE_INVALIDO);
        }
        this.usadoEn = ahora;
    }

    /** Lo deja sin efecto cuando el usuario pide un enlace nuevo: solo vale el último. */
    public void invalidar(Instant ahora) {
        if (usadoEn == null) {
            this.usadoEn = ahora;
        }
    }

    public Long getId() {
        return id;
    }

    public Long getUsuarioId() {
        return usuarioId;
    }

    public String getTokenHash() {
        return tokenHash;
    }

    public Instant getExpiraEn() {
        return expiraEn;
    }

    public Instant getUsadoEn() {
        return usadoEn;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }

    @Override
    public String toString() {
        return "TokenDeRecuperacion[id=" + id + ", usuarioId=" + usuarioId + "]";
    }
}
