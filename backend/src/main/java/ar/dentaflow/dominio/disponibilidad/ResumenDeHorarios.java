package ar.dentaflow.dominio.disponibilidad;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Horario del consultorio en una frase para el paciente (C-30): une los rangos de todos los profesionales y agrupa los
 * días seguidos con el mismo horario. P. ej. "lunes a viernes de 09:00 a 13:00 y de 14:00 a 18:00; sábado de 09:00 a
 * 12:00".
 */
public final class ResumenDeHorarios {

    private record Rango(LocalTime inicio, LocalTime fin) {
    }

    private record Grupo(DayOfWeek desde, DayOfWeek hasta, List<Rango> rangos) {
    }

    private ResumenDeHorarios() {
    }

    /** Vacío si no hay horarios cargados. */
    public static String describir(Collection<HorarioAtencion> horarios) {
        List<Grupo> grupos = new ArrayList<>();
        for (DayOfWeek dia : DayOfWeek.values()) {
            List<Rango> rangos = unir(horarios, dia);
            if (rangos.isEmpty()) {
                continue;
            }
            Grupo ultimo = grupos.isEmpty() ? null : grupos.getLast();
            if (ultimo != null && ultimo.hasta().getValue() + 1 == dia.getValue() && ultimo.rangos().equals(rangos)) {
                grupos.set(grupos.size() - 1, new Grupo(ultimo.desde(), dia, rangos));
            } else {
                grupos.add(new Grupo(dia, dia, rangos));
            }
        }
        return grupos.stream().map(ResumenDeHorarios::describir).collect(Collectors.joining("; "));
    }

    /** Rangos del día ordenados, con los superpuestos o contiguos fusionados. */
    private static List<Rango> unir(Collection<HorarioAtencion> horarios, DayOfWeek dia) {
        List<Rango> unidos = new ArrayList<>();
        horarios.stream()
                .filter(horario -> horario.getDia() == dia)
                .map(horario -> new Rango(horario.getInicio(), horario.getFin()))
                .sorted(Comparator.comparing(Rango::inicio))
                .forEach(rango -> {
                    Rango ultimo = unidos.isEmpty() ? null : unidos.getLast();
                    if (ultimo == null || rango.inicio().isAfter(ultimo.fin())) {
                        unidos.add(rango);
                    } else if (rango.fin().isAfter(ultimo.fin())) {
                        unidos.set(unidos.size() - 1, new Rango(ultimo.inicio(), rango.fin()));
                    }
                });
        return unidos;
    }

    private static String describir(Grupo grupo) {
        String dias = NombresDeDia.de(grupo.desde());
        if (grupo.desde() != grupo.hasta()) {
            boolean seguidos = grupo.desde().plus(1) == grupo.hasta();
            dias += (seguidos ? " y " : " a ") + NombresDeDia.de(grupo.hasta());
        }
        return dias + " " + grupo.rangos().stream()
                .map(rango -> "de " + rango.inicio() + " a " + rango.fin())
                .collect(Collectors.joining(" y "));
    }
}
