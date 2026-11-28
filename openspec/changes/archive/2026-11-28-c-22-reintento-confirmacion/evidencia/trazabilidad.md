# Trazabilidad C-22 — escenario → test

Rutas relativas a `backend/src/test/java/ar/dentaflow/` y a `frontend/src/`.

## recordatorios-turnos

| Requisito / escenario | Test |
|---|---|
| Segundo aviso — Pasaron X horas sin confirmar | `infraestructura/persistencia/notificaciones/SeleccionDeReintentosRepositorioTest.traeLosPendientesCuyoRecordatorioSeEnvioHastaElLimite`, `aplicacion/notificaciones/EnviarReintentosDeConfirmacionTest.dosEjecucionesSeguidas…`, `dominio/notificaciones/PoliticaDeReintentoDeConfirmacionTest` |
| Segundo aviso — Todavía no pasaron X horas | `SeleccionDeReintentosRepositorioTest.traeLosPendientes…` (límite + 1 s), `EnviarReintentosDeConfirmacionTest.noEnviaSiTodaviaNoPasaronXHorasNiAlTurnoConfirmado`, `PoliticaDeReintentoDeConfirmacionTest.unRecordatorioEnviadoUnSegundoDespues…` |
| Segundo aviso — El paciente confirmó con el primer aviso | `SeleccionDeReintentosRepositorioTest.noTraeTurnosEnOtroEstadoNiYaEmpezados`, `EnviarReintentosDeConfirmacionTest.noEnviaSiTodaviaNoPasaronXHorasNiAlTurnoConfirmado`, `EnviarReintentosDeConfirmacionTest.unTurnoConfirmadoEntreLaSeleccionYElEnvioQuedaOmitido` |
| Segundo aviso — Cancelado, con asistencia o ya empezado | `SeleccionDeReintentosRepositorioTest.noTraeTurnosEnOtroEstadoNiYaEmpezados` |
| Segundo aviso — Recordatorio que nunca salió | `SeleccionDeReintentosRepositorioTest.noTraeTurnosSinRecordatorioEnviado` |
| Segundo aviso — Paciente anonimizado | `SeleccionDeReintentosRepositorioTest.noTraeTurnosDePacientesAnonimizados` |
| Segundo aviso — Cambio de X | `EnviarReintentosDeConfirmacionTest.usaElPlazoVigenteSinReiniciar` |
| Un solo segundo aviso — Dos ejecuciones seguidas | `EnviarReintentosDeConfirmacionTest.dosEjecucionesSeguidasEnvianUnSoloSegundoAvisoYLoRegistranEnviado`, `presentacion/agenda/SegundoAvisoEnLaAgendaTest` |
| Un solo segundo aviso — Dos ejecuciones simultáneas (MySQL 8) | `aplicacion/notificaciones/EnviarReintentosConcurrenciaMySqlTest` (`@Tag("mysql")`, 5 repeticiones), `infraestructura/persistencia/notificaciones/RestriccionesNotificacionBase.aceptaUnReintentoJuntoAlRecordatorioYRechazaUnSegundoReintento` (H2 y MySQL) |
| Un solo segundo aviso — Falla y reintento | `EnviarReintentosDeConfirmacionTest.unFalloEnElPrimeroNoImpideElSegundoYSeReintentaEnLaEjecucionSiguiente` |
| Un solo segundo aviso — Tope de intentos (y falla permanente) | `EnviarReintentosDeConfirmacionTest.conTresIntentosOConFallaPermanenteNoSeReintenta`, `SeleccionDeReintentosRepositorioTest.segunElSegundoAvisoQueYaTenga` |
| Contenido del segundo aviso — Hora local | `aplicacion/notificaciones/PlantillaReintentoConfirmacionTest`, `EnviarReintentosDeConfirmacionTest.elEmailDiceQueSigueSinConfirmar…` |
| Sin DNI ni email en emails/logs | `PlantillaReintentoConfirmacionTest.noIncluyeDniNiTelefono`, `EnviarReintentosDeConfirmacionTest.losLogsNoTienenEmailNiDniDelPaciente` |
| Disparo externo — credencial correcta con `reintentos` | `presentacion/tareas/TareasSeguridadTest.conLaCredencialCorrectaEjecutaUnaVezYDevuelveElResumen`, `aplicacion/notificaciones/EjecutarAvisosProgramadosTest` |
| Disparo externo — falla de segundos avisos no deshace recordatorios | `TareasSeguridadTest.siFallanLosSegundosAvisosResponde200…`, `EjecutarAvisosProgramadosTest.unaFallaDeLosSegundosAvisos…` |
| Disparo externo — 401 (sin credencial, incorrecta, JWT, sin variable) | `TareasSeguridadTest.sinCredencial…` (verifica que ninguna pasada se ejecuta), `TareasSinTokenConfiguradoTest` |
| Disparo local programado | `infraestructura/scheduler/ProgramadorDeRecordatoriosTest` |
| Refactor sin cambio de comportamiento (C-18) | Suite de C-18 sin modificar: `EnviarRecordatoriosTest`, `EnviarRecordatoriosConcurrenciaMySqlTest`, `SinDatosPersonalesEnLogsRecordatoriosTest`, `SeleccionDeRecordatoriosRepositorioTest` |

## parametros-consultorio

| Requisito / escenario | Test |
|---|---|
| Plazo del segundo aviso — valor válido | `presentacion/configuracion/ParametrosControllerTest.elPlazoDelSegundoAvisoAceptaEnterosDeUnoASetentaYDos` |
| Plazo del segundo aviso — fuera de rango (0, 73, 2.5) | ídem |
| Catálogo cerrado (ocho claves) | `ParametrosControllerTest.elAdministradorListaLosOchoParametrosEnElOrdenDelCatalogo`, `dominio/configuracion/ClaveParametroTest`, `aplicacion/configuracion/ServicioDeParametrosTest.listarDevuelve…` |
| Valores por defecto provisorios / Catálogo y base coinciden | `infraestructura/persistencia/configuracion/RestriccionesParametrosBase` (H2 y MySQL) |
| Lectura tipada — plazo del segundo aviso como duración | `ServicioDeParametrosTest.elPlazoDelSegundoAvisoEsUnaDuracionEnHoras`, `ServicioDeParametrosIntegracionTest.elPlazoDelSegundoAvisoCambiaSinReiniciar` |

## agenda-interna

| Requisito / escenario | Test |
|---|---|
| Datos de cada turno — `sinConfirmar` en falso para confirmado | `presentacion/agenda/AgendaControllerTest.devuelve_el_contrato_de_la_agenda_con_instantes_en_utc` |
| Pendiente con segundo aviso / sin segundo aviso / omitida / ya no pendiente | `aplicacion/agenda/FilaDeAgendaTest`, `AgendaControllerTest.marca_sin_confirmar_el_turno_pendiente_con_segundo_aviso…`, `infraestructura/persistencia/agenda/LecturaDeAgendaBase.trae_el_estado_del_segundo_aviso_sin_duplicar_el_turno` (H2 y MySQL) |
| Profesional ve la alerta de sus turnos | `AgendaControllerTest.marca_sin_confirmar…` (token de profesional) |
| Sin datos sensibles del paciente | `AgendaControllerTest.marca_sin_confirmar…`, `LecturaDeAgendaBase.devuelve_los_datos_de_la_agenda_sin_datos_sensibles_del_paciente` |
| Alerta visible / Turno sin alerta | `features/agenda/TarjetaDeTurno.test.tsx`, `features/agenda/VistaDiaria.test.tsx`, `features/agenda/VistaSemanal.test.tsx` |
| El paciente confirma después de la alerta | `presentacion/agenda/SegundoAvisoEnLaAgendaTest` (backend de punta a punta) |
