package ar.dentaflow.aplicacion.notificaciones;

import ar.dentaflow.aplicacion.configuracion.ParametrosDelConsultorio;
import ar.dentaflow.dominio.notificaciones.CandidatoARecordatorio;
import ar.dentaflow.dominio.notificaciones.NotificacionRepositorio;
import ar.dentaflow.dominio.notificaciones.PoliticaDeRecordatorio;
import ar.dentaflow.dominio.notificaciones.ResumenDeEjecucion;
import ar.dentaflow.dominio.notificaciones.TipoNotificacion;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Envía el recordatorio por email de los turnos pendientes que empiezan dentro de la antelación configurada (C-18,
 * spec recordatorios-turnos, design D4 y D6). La disparan el cron externo ({@code POST /api/tareas/recordatorios})
 * y, en desarrollo, el programador local. Es idempotente: se puede ejecutar varias veces, incluso a la vez. El
 * reclamo, el envío y el registro por turno los hace {@link ProcesadorDeAvisosProgramados} (C-22 design D3).
 */
@Service
public class EnviarRecordatorios {

    private static final Logger LOG = LoggerFactory.getLogger(EnviarRecordatorios.class);

    private final NotificacionRepositorio notificaciones;
    private final ParametrosDelConsultorio parametros;
    private final ProcesadorDeAvisosProgramados procesador;
    private final Clock reloj;
    private final ProcesadorDeAvisosProgramados.Aviso aviso;
    private final PoliticaDeRecordatorio politica = new PoliticaDeRecordatorio();

    public EnviarRecordatorios(NotificacionRepositorio notificaciones, ParametrosDelConsultorio parametros,
            ProcesadorDeAvisosProgramados procesador, PlantillaRecordatorio plantilla, Clock reloj) {
        this.notificaciones = notificaciones;
        this.parametros = parametros;
        this.procesador = procesador;
        this.reloj = reloj;
        this.aviso = new ProcesadorDeAvisosProgramados.Aviso(TipoNotificacion.RECORDATORIO, "recordatorio",
                plantilla::armar);
    }

    /** Ejecuta una pasada completa y devuelve el resumen, sin datos personales. */
    public ResumenDeEjecucion ejecutar() {
        Instant ahora = reloj.instant();
        PoliticaDeRecordatorio.Ventana ventana = politica.ventana(ahora, parametros.antelacionRecordatorio());
        List<CandidatoARecordatorio> candidatos =
                notificaciones.candidatosARecordatorio(ventana.desde(), ventana.hasta());
        ResumenDeEjecucion resumen = procesador.procesar(aviso, candidatos, ahora);
        LOG.info("recordatorios: seleccionados={} enviados={} fallidos={} omitidos={}", resumen.seleccionados(),
                resumen.enviados(), resumen.fallidos(), resumen.omitidos());
        return resumen;
    }
}
