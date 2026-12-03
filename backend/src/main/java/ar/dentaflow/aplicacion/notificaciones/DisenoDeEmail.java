package ar.dentaflow.aplicacion.notificaciones;

/**
 * Diseño HTML común de los correos (C-30, design D3; spec correo-transaccional "Diseño común legible en clientes
 * web"). Es compatible con Gmail: documento completo en español, tabla centrada de hasta 600 px, estilos en línea,
 * enlaces como botones y un pie de privacidad. No usa scripts, imágenes, hojas de estilo ni fuentes externas. Todo
 * texto que recibe se escapa, salvo {@code cuerpoHtml} de {@link #documento}, que ya viene armado con estos métodos.
 */
public final class DisenoDeEmail {

    public static final String MARCA = "DentaFlow";
    public static final String PIE = "Recibiste este correo por un turno o una cuenta en el consultorio. "
            + "No respondas con datos de salud: este buzón no es un canal clínico.";

    /** Turquesa de la marca ({@code marca-700}): contraste AA con texto blanco. */
    private static final String COLOR_MARCA = "#0f766e";
    private static final String COLOR_TEXTO = "#1f2937";
    private static final String COLOR_SUAVE = "#4b5563";
    private static final String FUENTE = "font-family:Arial,Helvetica,sans-serif;";

    private DisenoDeEmail() {
    }

    /** Documento completo. {@code resumen} es el texto oculto que Gmail muestra en la bandeja. */
    public static String documento(String titulo, String resumen, String cuerpoHtml) {
        return """
                <!DOCTYPE html>
                <html lang="es">
                <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1">
                <title>%s</title>
                </head>
                <body style="margin:0;padding:0;background-color:#f1f5f9;">
                <div style="display:none;max-height:0;overflow:hidden;">%s</div>
                <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f1f5f9;">
                <tr><td align="center" style="padding:24px 12px;">
                <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="width:100%%;max-width:600px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:8px;">
                <tr><td style="background-color:%s;border-radius:8px 8px 0 0;padding:16px 24px;%scolor:#ffffff;font-size:20px;font-weight:bold;">%s</td></tr>
                <tr><td style="padding:24px;%scolor:%s;font-size:16px;line-height:1.5;">
                %s
                </td></tr>
                <tr><td style="padding:16px 24px;border-top:1px solid #e2e8f0;%scolor:%s;font-size:12px;line-height:1.5;">%s</td></tr>
                </table>
                </td></tr>
                </table>
                </body>
                </html>
                """.formatted(escapar(titulo), escapar(resumen), COLOR_MARCA, FUENTE, MARCA, FUENTE, COLOR_TEXTO,
                cuerpoHtml.strip(), FUENTE, COLOR_SUAVE, PIE);
    }

    /** Párrafo con el texto escapado. */
    public static String parrafo(String texto) {
        return "<p style=\"margin:0 0 16px;\">" + escapar(texto) + "</p>";
    }

    /** Enlace principal con forma de botón. */
    public static String boton(String href, String texto) {
        return "<p style=\"margin:24px 0;\"><a href=\"" + escapar(href) + "\" style=\"display:inline-block;"
                + "background-color:" + COLOR_MARCA + ";color:#ffffff;text-decoration:none;font-weight:bold;"
                + "padding:12px 20px;border-radius:6px;\">" + escapar(texto) + "</a></p>";
    }

    /** Enlace secundario, subrayado y en el color de la marca. */
    public static String enlace(String href, String texto) {
        return "<a href=\"" + escapar(href) + "\" style=\"color:" + COLOR_MARCA + ";text-decoration:underline;\">"
                + escapar(texto) + "</a>";
    }

    /** Tabla de datos del turno: pares etiqueta y valor. */
    public static String datos(String... etiquetasYValores) {
        if (etiquetasYValores.length % 2 != 0) {
            throw new IllegalArgumentException("Cada etiqueta necesita su valor");
        }
        StringBuilder filas = new StringBuilder("<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" "
                + "border=\"0\" style=\"margin:0 0 16px;background-color:#f0fdfa;border-radius:6px;width:100%;\">");
        for (int i = 0; i < etiquetasYValores.length; i += 2) {
            filas.append("<tr><td style=\"padding:6px 12px;font-weight:bold;vertical-align:top;white-space:nowrap;\">")
                    .append(escapar(etiquetasYValores[i]))
                    .append("</td><td style=\"padding:6px 12px;\">")
                    .append(escapar(etiquetasYValores[i + 1]))
                    .append("</td></tr>");
        }
        return filas.append("</table>").toString();
    }

    public static String escapar(String texto) {
        StringBuilder salida = new StringBuilder(texto.length());
        for (char c : texto.toCharArray()) {
            switch (c) {
                case '&' -> salida.append("&amp;");
                case '<' -> salida.append("&lt;");
                case '>' -> salida.append("&gt;");
                case '"' -> salida.append("&quot;");
                case '\'' -> salida.append("&#39;");
                default -> salida.append(c);
            }
        }
        return salida.toString();
    }
}
