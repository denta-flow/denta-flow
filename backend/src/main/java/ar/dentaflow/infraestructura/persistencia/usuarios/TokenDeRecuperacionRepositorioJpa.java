package ar.dentaflow.infraestructura.persistencia.usuarios;

import ar.dentaflow.dominio.usuarios.TokenDeRecuperacion;
import ar.dentaflow.dominio.usuarios.TokenDeRecuperacionRepositorio;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

/** Implementación Spring Data del puerto {@link TokenDeRecuperacionRepositorio} (C-29); sin borrado. */
public interface TokenDeRecuperacionRepositorioJpa
        extends Repository<TokenDeRecuperacion, Long>, TokenDeRecuperacionRepositorio {

    TokenDeRecuperacion save(TokenDeRecuperacion token);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from TokenDeRecuperacion t where t.tokenHash = :hash")
    Optional<TokenDeRecuperacion> findPorHashBloqueando(@Param("hash") String hash);

    @Query("select t from TokenDeRecuperacion t where t.usuarioId = :usuarioId and t.usadoEn is null "
            + "and t.expiraEn > :ahora")
    List<TokenDeRecuperacion> findVigentes(@Param("usuarioId") Long usuarioId, @Param("ahora") Instant ahora);

    @Override
    default TokenDeRecuperacion guardar(TokenDeRecuperacion token) {
        return save(token);
    }

    @Override
    default Optional<TokenDeRecuperacion> buscarPorHashParaUsar(String tokenHash) {
        return findPorHashBloqueando(tokenHash);
    }

    @Override
    default List<TokenDeRecuperacion> vigentesDe(Long usuarioId, Instant ahora) {
        return findVigentes(usuarioId, ahora);
    }
}
