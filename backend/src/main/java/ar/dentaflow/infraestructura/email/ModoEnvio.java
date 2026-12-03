package ar.dentaflow.infraestructura.email;

/** Por dónde salen los emails ({@code APP_MAIL_MODO}, design D4 y D7 de C-14; design D1 de C-30). */
public enum ModoEnvio {
    /** Servidor SMTP real (Brevo o Gmail, según {@code SPRING_MAIL_*}). */
    SMTP,
    /** En memoria, sin conexión: desarrollo local, pruebas y E2E (C-19). Es el valor por defecto. */
    SIMULADO,
    /**
     * Sinónimo de {@link #SIMULADO} para desarrollo (C-30): mismo canal en memoria. No imprime el cuerpo de los
     * correos, porque sus enlaces llevan tokens (Ley 25.326).
     */
    CONSOLA
}
