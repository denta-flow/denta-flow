package ar.dentaflow.dominio.usuarios;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

/** Puerto de persistencia de los tokens de recuperación de contraseña (C-29). Solo conoce hashes. */
public interface TokenDeRecuperacionRepositorio {

    TokenDeRecuperacion guardar(TokenDeRecuperacion token);

    /** Busca por el hash SHA-256 bloqueando la fila, para que dos restablecimientos no usen el mismo token. */
    Optional<TokenDeRecuperacion> buscarPorHashParaUsar(String tokenHash);

    /** Tokens sin usar y sin vencer del usuario. */
    List<TokenDeRecuperacion> vigentesDe(Long usuarioId, Instant ahora);
}
