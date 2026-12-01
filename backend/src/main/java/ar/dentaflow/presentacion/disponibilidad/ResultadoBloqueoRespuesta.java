package ar.dentaflow.presentacion.disponibilidad;

import ar.dentaflow.aplicacion.disponibilidad.ResultadoBloqueo;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

/** Bloqueo guardado y aviso de los turnos que quedan dentro de su franja. */
public record ResultadoBloqueoRespuesta(
        BloqueoRespuesta bloqueo,
        @Schema(description = "Turnos pendiente o confirmado del ámbito que se superponen con la franja del "
                + "bloqueo, ordenados por inicio y sin datos del paciente; no se modifican (DD-12, PA-11)")
        List<TurnoAfectadoRespuesta> turnosAfectados) {

    static ResultadoBloqueoRespuesta de(ResultadoBloqueo resultado) {
        return new ResultadoBloqueoRespuesta(BloqueoRespuesta.de(resultado.bloqueo()),
                resultado.turnosAfectados().stream().map(TurnoAfectadoRespuesta::de).toList());
    }
}
