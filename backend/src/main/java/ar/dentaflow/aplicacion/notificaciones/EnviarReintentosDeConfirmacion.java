package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.aplicacion.configuracion.ParametrosDelConsultorio;
import ar.dentaflow.dominio.notificaciones.CandidatoARecordatorio;
import ar.dentaflow.dominio.notificaciones.NotificacionRepositorio;
import ar.dentaflow.dominio.notificaciones.PoliticaDeReintentoDeConfirmacion;
import ar.dentaflow.dominio.notificaciones.ResumenDeEjecucion;
import ar.dentaflow.dominio.notificaciones.TipoNotificacion;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Envía el segundo aviso por email a los turnos que siguen pendientes X horas después de su recordatorio (C-22,
 * US-033, RN-NO-03, design D3 y D4). Lo disparan, después de los recordatorios, el cron externo
 * ({@code POST /api/tareas/recordatorios}) y el programador local. Idempotente como el recordatorio: un turno recibe
 * un solo segundo aviso, que queda registrado y es la alerta que ve recepción en la agenda.
 */
@Service
public class EnviarReintentosDeConfirmacion {

    private static final Logger LOG = LoggerFactory.getLogger(EnviarReintentosDeConfirmacion.class);

    private final NotificacionRepositorio notificaciones;
    private final ParametrosDelConsultorio parametros;
    private final ProcesadorDeAvisosProgramados procesador;
    private final Clock reloj;
    private final ProcesadorDeAvisosProgramados.Aviso aviso;
    private final PoliticaDeReintentoDeConfirmacion politica = new PoliticaDeReintentoDeConfirmacion();

    public EnviarReintentosDeConfirmacion(NotificacionRepositorio notificaciones, ParametrosDelConsultorio parametros,
            ProcesadorDeAvisosProgramados procesador, PlantillaReintentoConfirmacion plantilla, Clock reloj) {
        this.notificaciones = notificaciones;
        this.parametros = parametros;
        this.procesador = procesador;
        this.reloj = reloj;
        this.aviso = new ProcesadorDeAvisosProgramados.Aviso(TipoNotificacion.REINTENTO, "reintento",
                plantilla::armar);
    }

    /** Ejecuta una pasada completa y devuelve el resumen, sin datos personales. */
    public ResumenDeEjecucion ejecutar() {
        Instant ahora = reloj.instant();
        Instant limite = politica.limite(ahora, parametros.plazoReintentoConfirmacion());
        List<CandidatoARecordatorio> candidatos = notificaciones.candidatosAReintento(ahora, limite);
        ResumenDeEjecucion resumen = procesador.procesar(aviso, candidatos, ahora);
        LOG.info("reintentos: seleccionados={} enviados={} fallidos={} omitidos={}", resumen.seleccionados(),
                resumen.enviados(), resumen.fallidos(), resumen.omitidos());
        return resumen;
    }
}
