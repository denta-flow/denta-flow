package ar.dentaflow.aplicacion.notificaciones;

/** Etiqueta de estado que encabeza cada correo (C-30). Fondo y texto con contraste AA. */
public enum EtiquetaDeEmail {
    PENDIENTE("Pendiente de confirmación", "#fef3c7", "#78350f"),
    CONFIRMADO("Asistencia confirmada", "#d1fae5", "#065f46"),
    REPROGRAMADO("Turno reprogramado", "#dbeafe", "#1e3a8a"),
    CANCELADO("Turno cancelado", "#fee2e2", "#7f1d1d"),
    DISPONIBLE("Turno disponible", "#ccfbf1", "#134e4a"),
    CUENTA("Seguridad de tu cuenta", "#e2e8f0", "#1e293b");

    private final String texto;
    private final String fondo;
    private final String color;

    EtiquetaDeEmail(String texto, String fondo, String color) {
        this.texto = texto;
        this.fondo = fondo;
        this.color = color;
    }

    public String texto() {
        return texto;
    }

    String fondo() {
        return fondo;
    }

    String color() {
        return color;
    }
}
