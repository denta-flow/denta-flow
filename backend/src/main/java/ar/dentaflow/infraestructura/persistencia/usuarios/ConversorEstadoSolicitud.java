package ar.dentaflow.infraestructura.persistencia.usuarios;

import ar.dentaflow.dominio.usuarios.EstadoSolicitudDeAcceso;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/** Guarda el {@link EstadoSolicitudDeAcceso} como su código en minúsculas (C-29, CHECK de la tabla). */
@Converter
public class ConversorEstadoSolicitud implements AttributeConverter<EstadoSolicitudDeAcceso, String> {

    @Override
    public String convertToDatabaseColumn(EstadoSolicitudDeAcceso estado) {
        return estado == null ? null : estado.codigo();
    }

    @Override
    public EstadoSolicitudDeAcceso convertToEntityAttribute(String codigo) {
        return codigo == null ? null : EstadoSolicitudDeAcceso.desdeCodigo(codigo);
    }
}
