package ar.dentaflow.dominio.notificaciones;

/**
 * Resultado de una ejecución de los recordatorios (C-18, design D5): solo cantidades, sin datos personales.
 *
 * @param seleccionados turnos que estaban en la ventana y se intentaron reclamar
 * @param enviados      recordatorios que el servidor de correo aceptó
 * @param fallidos      envíos que fallaron en esta ejecución
 * @param omitidos      turnos que otra ejecución ya había tomado o que dejaron de estar pendientes
 */
public record ResumenDeEjecucion(int seleccionados, int enviados, int fallidos, int omitidos) {

    public static ResumenDeEjecucion vacio() {
        return new ResumenDeEjecucion(0, 0, 0, 0);
    }
}
