package ar.dentaflow.presentacion.publico;

import ar.dentaflow.aplicacion.agenda.ReglasDeConsultaDeHuecos;
import ar.dentaflow.aplicacion.configuracion.ParametrosDelConsultorio;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Reglas públicas de la reserva para el asistente del paciente (C-26, design D3): la anticipación mínima (parámetro de
 * C-07) y el horizonte de consulta de huecos (configuración del entorno). Ruta pública y sin caché, para que un cambio
 * del administrador se vea al instante. No expone datos personales.
 */
@RestController
@RequestMapping("/api/publico/reglas-reserva")
@Tag(name = "Reserva pública", description = "Endpoints sin autenticación para el paciente")
public class ReglasReservaPublicoController {

    private final ParametrosDelConsultorio parametros;
    private final ReglasDeConsultaDeHuecos reglasDeHuecos;

    public ReglasReservaPublicoController(ParametrosDelConsultorio parametros,
            ReglasDeConsultaDeHuecos reglasDeHuecos) {
        this.parametros = parametros;
        this.reglasDeHuecos = reglasDeHuecos;
    }

    @GetMapping
    @Operation(summary = "Reglas de la reserva",
            description = "Anticipación mínima en horas y cantidad máxima de días por consulta de horarios")
    @ApiResponse(responseCode = "200", description = "Reglas vigentes")
    public ResponseEntity<ReglasReservaRespuesta> obtener() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new ReglasReservaRespuesta(parametros.anticipacionMinima().toHours(),
                        reglasDeHuecos.diasMaximos()));
    }
}
