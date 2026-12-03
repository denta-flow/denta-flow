package ar.dentaflow.aplicacion.notificaciones;

import java.time.Instant;

/**
 * Lo que entra en un email del turno: solo lo necesario (minimización, Ley 25.326). Sin DNI ni teléfono; del
 * paciente, la dirección y el nombre de pila. {@link #toString()} no muestra nada.
 *
 * @param enlaces los del paciente para su turno; {@code null} en la oferta de lista de espera, que todavía no es un turno
 */
public record DatosDelEmail(String destinatario, String nombrePaciente, Instant inicio, int duracionMinutos,
        String prestacion, String profesional, EnlacesDelTurno enlaces, DatosDelConsultorio consultorio) {

    @Override
    public String toString() {
        return "DatosDelEmail[***]";
    }
}
