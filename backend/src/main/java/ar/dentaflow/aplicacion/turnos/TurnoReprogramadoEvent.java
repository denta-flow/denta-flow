package ar.dentaflow.aplicacion.turnos;

import ar.dentaflow.dominio.turnos.EstadoTurno;
import java.time.Instant;

/**
 * El turno cambió de horario o de profesional (C-30). Lleva la foto de este cambio, para que dos reprogramaciones
 * seguidas informen cada una su horario. Sin datos personales.
 */
public record TurnoReprogramadoEvent(long turnoId, Instant inicioAnterior, Instant inicio, Instant fin,
        long profesionalId, EstadoTurno estado) {
}
