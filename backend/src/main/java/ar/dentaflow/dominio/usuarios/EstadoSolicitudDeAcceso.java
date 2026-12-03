package ar.dentaflow.dominio.usuarios;

import ar.dentaflow.dominio.comun.ValidacionDeDominioException;
import java.util.Arrays;

/** Estado de una solicitud de acceso del personal (C-29, design D4). El código es el que se guarda en la base. */
public enum EstadoSolicitudDeAcceso {

    PENDIENTE("pendiente"),
    APROBADA("aprobada"),
    RECHAZADA("rechazada");

    private final String codigo;

    EstadoSolicitudDeAcceso(String codigo) {
        this.codigo = codigo;
    }

    public String codigo() {
        return codigo;
    }

    public static EstadoSolicitudDeAcceso desdeCodigo(String codigo) {
        return Arrays.stream(values())
                .filter(estado -> estado.codigo.equals(codigo))
                .findFirst()
                .orElseThrow(() -> new ValidacionDeDominioException("Estado de solicitud desconocido"));
    }
}
