package ar.dentaflow.dominio.usuarios;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

/**
 * Huella de los tokens que viajan en enlaces (recuperación de contraseña de C-29 y verificación de email de C-32,
 * design D2): SHA-256 en hexadecimal, 64 caracteres. Con 256 bits aleatorios un hash rápido alcanza y permite buscar
 * por igualdad sobre un índice único; la base nunca guarda el token.
 */
public final class HuellaDeToken {

    private HuellaDeToken() {
    }

    public static String de(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 no está disponible", e);
        }
    }
}
