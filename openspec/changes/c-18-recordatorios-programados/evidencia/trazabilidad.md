# Trazabilidad C-18 — escenario → test

Rutas relativas a `backend/src/test/java/ar/dentaflow/`. `[mysql]` = `@Tag("mysql")`, corre con `./mvnw verify -Pit-mysql`.

## recordatorios-turnos

| Requirement / Scenario | Test |
|---|---|
| Selección — Turno dentro de la ventana | `dominio/notificaciones/PoliticaDeRecordatorioTest.laVentanaEmpiezaDespuesDeAhoraYTerminaIncluyendoLaAntelacion`, `infraestructura/persistencia/notificaciones/SeleccionDeRecordatoriosRepositorioTest.traeSoloLosTurnosPendientesDentroDeLaVentana`, `aplicacion/notificaciones/EnviarRecordatoriosTest.dosEjecucionesSeguidas...` |
| Selección — Turno fuera de la ventana | `PoliticaDeRecordatorioTest.laVentana...`, `SeleccionDeRecordatoriosRepositorioTest.traeSoloLos...`, `EnviarRecordatoriosTest.noRecuerdaTurnosFueraDeLaVentanaNiConfirmados` |
| Selección — Borde exacto de la ventana | `PoliticaDeRecordatorioTest.laVentana...`, `SeleccionDeRecordatoriosRepositorioTest.traeSoloLos...` |
| Selección — Turno ya empezado | `PoliticaDeRecordatorioTest.laVentana...`, `SeleccionDeRecordatoriosRepositorioTest.traeSoloLos...` |
| Selección — Turno confirmado o cancelado | `SeleccionDeRecordatoriosRepositorioTest.noTraeTurnosEnOtroEstado` (los cinco estados), `EnviarRecordatoriosTest.noRecuerdaTurnos...NiConfirmados` |
| Selección — Paciente anonimizado | `SeleccionDeRecordatoriosRepositorioTest.noTraeTurnosDePacientesAnonimizados` |
| Selección — Cambio de la antelación | `EnviarRecordatoriosTest.usaLaAntelacionVigenteSinReiniciar`, `PoliticaDeRecordatorioTest.laVentanaUsaLaAntelacionRecibida` |
| Un solo recordatorio — Dos ejecuciones seguidas | `EnviarRecordatoriosTest.dosEjecucionesSeguidasEnvianUnSoloEmailYLoRegistranEnviadoConElInstanteDelReloj` |
| Un solo recordatorio — Dos ejecuciones simultáneas | `aplicacion/notificaciones/EnviarRecordatoriosConcurrenciaMySqlTest` [mysql], `@RepeatedTest(5)`; clave única: `infraestructura/persistencia/notificaciones/RestriccionesNotificacionBase.rechazaUnSegundoRecordatorioDelMismoTurno` (H2 y [mysql]) |
| Un solo recordatorio — Registro del envío | `EnviarRecordatoriosTest.dosEjecucionesSeguidas...` (`enviada`, `enviada_en` = reloj) |
| Contenido — Hora local en el email | `aplicacion/notificaciones/PlantillaRecordatorioTest.muestraLaHoraDelConsultorio...` (13:00Z → 02/12/2026 10:00), `PlantillaRecordatorioTest.noIncluyeDniNiTelefono`, `EnviarRecordatoriosTest.elEmailLlevaLaHoraLocalYLosEnlacesDelTurno` |
| Fallos — Falla de un envío | `EnviarRecordatoriosTest.unFalloEnElPrimeroNoImpideElSegundoYSeReintentaEnLaEjecucionSiguiente` |
| Fallos — Reintento exitoso | `EnviarRecordatoriosTest.unFalloEnElPrimero...` (segunda ejecución: `enviada`, 2 intentos), `dominio/notificaciones/NotificacionTest.unaFallidaTransitoriaSeReabreEnCursoSinMotivoYConservaLosIntentos` |
| Fallos — Tope de intentos | `EnviarRecordatoriosTest.conTresIntentosOConFallaPermanenteNoSeReintenta`, `PoliticaDeRecordatorioTest.puedeReintentar`, `SeleccionDeRecordatoriosRepositorioTest.segunLaNotificacionDeRecordatorioQueYaTenga` |
| Fallos — Falla permanente | `EnviarRecordatoriosTest.conTresIntentosOConFallaPermanenteNoSeReintenta`, `PoliticaDeRecordatorioTest.puedeReintentar`, `NotificacionTest.noSeReabreConTresIntentosConFallaPermanenteNiDesdeOtroEstado` |
| Fallos — Envío interrumpido | `EnviarRecordatoriosTest.unEnvioInterrumpidoHaceDieciseisMinutosSeReintentaYCuentaElIntento`, `PoliticaDeRecordatorioTest.puedeReintentar` (14, 15 y 16 min) |
| Disparo externo — Llamada con la credencial correcta | `presentacion/tareas/TareasSeguridadTest.conLaCredencialCorrectaEjecutaUnaVezYDevuelveElResumen`, `infraestructura/seguridad/CredencialDeTareaFilterTest.conElTokenCorrectoSigueLaCadenaAutenticadoComoTarea` |
| Disparo externo — Sin credencial | `TareasSeguridadTest.sinCredencialConOtraOSoloConElJwtDeUnAdministradorDa401YNoEjecuta`, `CredencialDeTareaFilterTest.sinElTokenCorrectoResponde401SinSeguirLaCadena` |
| Disparo externo — Credencial incorrecta | ídem (otro valor, más largo, más corto, con prefijo `Bearer`) |
| Disparo externo — Token de administrador | `TareasSeguridadTest.sinCredencial...SoloConElJwtDeUnAdministrador...`, `TareasSeguridadTest.otraRutaBajoTareasTambienExigeLaCredencial` |
| Disparo externo — Variable sin configurar | `presentacion/tareas/TareasSinTokenConfiguradoTest`, `CredencialDeTareaFilterTest.sinUnTokenConfiguradoValidoRechazaTodoInclusoElMismoValor` |
| Disparo local — Perfil de pruebas | `infraestructura/scheduler/ProgramadorDeRecordatoriosTest.EnElPerfilDePruebas`, `ProgramadorDeRecordatoriosTest.sinLaPropiedadNoHayProgramador` |
| Disparo local — Perfil de desarrollo | `ProgramadorDeRecordatoriosTest.conLaPropiedadElProgramadorEjecutaElEnvio`, `.seProgramaCadaQuinceMinutos`, `.elPerfilDevLoHabilitaYElComunLoDejaApagado` |
| (Ley 25.326) Sin datos personales en logs | `aplicacion/notificaciones/SinDatosPersonalesEnLogsRecordatoriosTest`, `TareasSinTokenConfiguradoTest` (aviso de arranque sin secretos) |

## parametros-consultorio (modificada)

| Requirement / Scenario | Test |
|---|---|
| Catálogo — Listado (siete claves, tras integrar C-20 y C-21) | `presentacion/configuracion/ParametrosControllerTest.elAdministradorListaLosSieteParametrosEnElOrdenDelCatalogo`, `aplicacion/configuracion/ServicioDeParametrosTest.listarDevuelveLasFilasEnElOrdenDelCatalogo...` |
| Catálogo — Consulta de un parámetro | `ParametrosControllerTest.obtenerUnParametroYUnaClaveDesconocida` |
| Catálogo — Clave desconocida (`recordatorios-por-turno`) | `ParametrosControllerTest.obtenerUnParametroYUnaClaveDesconocida`, `.editarUnaClaveDesconocidaDa404`, `dominio/configuracion/ClaveParametroTest.unCodigoFueraDelCatalogoEsUnRecursoNoEncontrado`, `ServicioDeParametrosTest.unaClaveDesconocidaEsNoEncontradaSinTocarElRepositorio` |
| Catálogo — Antelación del recordatorio fuera de rango | `ParametrosControllerTest.laAntelacionDelRecordatorioFueraDeRangoDa400YNoCambia`, `ClaveParametroTest.laAntelacionDelRecordatorioEsUnEnteroDeHorasEntreUnoYCientoSesentaYOcho` |
| Valores por defecto — Base recién migrada | `infraestructura/persistencia/configuracion/RestriccionesParametrosBase.laBaseRecienMigradaTieneExactamenteLosSieteParametrosProvisorios` y `.losValoresInicialesSonLosDelDiseno` (H2 y [mysql]) |
| Valores por defecto — Catálogo y base coinciden | `infraestructura/persistencia/configuracion/CatalogoDeParametrosConsistenciaTest`, `ParametroRepositorioTest.listaUnaFilaPorClaveDelCatalogo` |
| Lectura tipada — Antelación del recordatorio como duración | `ServicioDeParametrosTest.laAntelacionDelRecordatorioEsUnaDuracionEnHoras`, `aplicacion/configuracion/ServicioDeParametrosIntegracionTest.laAntelacionDelRecordatorioCambiaSinReiniciar` |
| Lectura tipada — demás escenarios (sin cambios de C-07) | tests existentes de C-07, siguen en verde |

## autorizacion-por-rol (modificada)

| Requirement / Scenario | Test |
|---|---|
| Rutas públicas — Estado de salud / Login sin token | `infraestructura/seguridad/SeguridadIntegracionTest` (existente, sigue en verde) |
| Rutas públicas — Tarea sin credencial de tarea | `TareasSeguridadTest.sinCredencial...`, `TareasSeguridadTest.laCredencialDeTareaNoAbreElRestoDeLaApi` |
