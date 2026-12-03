import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AvisoDeExito, MensajeDeErrorBanner } from '../../components/badge/BannerDeAviso'
import { Dialogo } from '../../components/formulario/Dialogo'
import {
  CLASES_BOTON_PRIMARIO,
  CLASES_BOTON_SECUNDARIO,
  CLASES_CELDA_DE_ENCABEZADO,
  CLASES_CONTENEDOR_DE_TABLA,
  CLASES_CONTROL,
  CLASES_ENCABEZADO_DE_TABLA,
  CLASES_ENCABEZADO_FIJO,
  CLASES_FILA_DE_TABLA,
  CLASES_TARJETA_MARCA,
} from '../../components/formulario/estilos'
import { IconoDeAccion } from '../../components/marca/IconoDeAccion'
import { Celda } from '../../components/tabla/Celda'
import { PanelLayout } from '../auth/PanelLayout'
import { useSesion } from '../auth/contextoSesion'
import {
  idDePacienteDe,
  useFichaDePaciente,
  usePacientes,
  TAMANO_DE_PAGINA,
  type FiltroDePacientes,
  type IndicadoresDePacientes,
  type PacienteDelPanel,
} from './api'
import { FichaDePacienteDialogo, type VistaDelPaciente } from './FichaDePacienteDialogo'
import { FormularioAltaDePaciente } from './FormularioAltaDePaciente'

/** Espera desde la última tecla antes de buscar, para no pedir una página por letra. */
const ESPERA_DE_BUSQUEDA_MS = 300

/** Vista que abre la agenda (C-28): `/panel/pacientes?paciente=<id>&vista=historia-clinica`. */
const VISTA_HISTORIA_CLINICA = 'historia-clinica'

/**
 * Base de los botones de acción por fila (C-29, design D9): compactos para que las cuatro entren en una sola fila a
 * 1440 px con el menú lateral, con ícono y texto corto que no se corta. El nombre accesible completo va en aria-label.
 */
const BASE_ACCION_DE_FILA =
  'inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold no-underline transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-foco'

/** Cada acción con su color, en claro y en oscuro (C-29). El nombre accesible no depende del color. */
const CLASES_DE_ACCION = {
  historia: `${BASE_ACCION_DE_FILA} bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-600 hover:text-white dark:border-indigo-400/40 dark:bg-indigo-400/10 dark:text-indigo-200 dark:hover:bg-indigo-500 dark:hover:text-white`,
  // En oscuro, los tokens del tema: el modo oscuro de la app remapea los grises slate y el texto quedaba ilegible.
  ficha: `${BASE_ACCION_DE_FILA} bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200 dark:border-borde dark:bg-tarjeta-suave dark:text-texto dark:hover:bg-tarjeta-hover`,
  agendar: `${BASE_ACCION_DE_FILA} bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-600 hover:text-white dark:border-teal-400/40 dark:bg-teal-400/10 dark:text-teal-200 dark:hover:bg-teal-500 dark:hover:text-white`,
  espera: `${BASE_ACCION_DE_FILA} bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-500 hover:text-white dark:border-amber-400/40 dark:bg-amber-400/10 dark:text-amber-200 dark:hover:bg-amber-500 dark:hover:text-white`,
} as const

const FILTROS: { valor: FiltroDePacientes; etiqueta: string }[] = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'con_turnos', etiqueta: 'Con turnos' },
  { valor: 'con_ausencias', etiqueta: 'Con ausencias' },
]

interface PacienteAbierto {
  paciente: Pick<PacienteDelPanel, 'id' | 'nombre' | 'apellido'>
  vista: VistaDelPaciente
}

function iniciales(paciente: Pick<PacienteDelPanel, 'nombre' | 'apellido'>): string {
  return `${paciente.nombre.trim().charAt(0)}${paciente.apellido.trim().charAt(0)}`.toLocaleUpperCase('es-AR')
}

/** Tarjetas de indicadores (C-29, design D7): con el alcance del rol, sin depender de la búsqueda ni del filtro. */
function TarjetasDeIndicadores({ indicadores }: { indicadores: IndicadoresDePacientes }) {
  const tarjetas = [
    { etiqueta: 'Total de pacientes', valor: indicadores.total, acento: 'bg-marca-600 dark:bg-turquesa' },
    { etiqueta: 'Con turnos registrados', valor: indicadores.conTurnos, acento: 'bg-teal-500' },
    { etiqueta: 'Con ausencias', valor: indicadores.conAusencias, acento: 'bg-rose-500' },
  ]
  return (
    <section aria-label="Indicadores de pacientes" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {tarjetas.map((tarjeta) => (
        <div key={tarjeta.etiqueta} className={`${CLASES_TARJETA_MARCA} flex items-center gap-3 p-4`}>
          <span aria-hidden="true" className={`h-10 w-1.5 shrink-0 rounded-full ${tarjeta.acento}`} />
          <div className="flex flex-col">
            <p className="text-sm font-medium text-texto-suave">{tarjeta.etiqueta}</p>
            <p className="text-2xl font-bold tabular-nums text-texto">{tarjeta.valor}</p>
          </div>
        </div>
      ))}
    </section>
  )
}

/**
 * Sección Pacientes del panel (C-27; spec panel-pacientes). Buscador instantáneo, contador y paginación; por fila, la
 * ficha con el historial y, para administrador y recepción, accesos que precargan al paciente por id (nunca el DNI en
 * la URL, design D2). El backend limita al profesional a sus propios pacientes.
 *
 * C-28: profesional y administrador tienen además "Historia clínica" por fila y la pueden abrir directo con
 * `?paciente=<id>&vista=historia-clinica` (desde la agenda). Recepción nunca la ve (spec historia-clinica).
 *
 * C-29: indicadores, filtro rápido por chips, avatar con iniciales, contacto con íconos, acciones con color propio en
 * una fila que no se apila y "Nuevo paciente" para administrador y recepción.
 */
export function PacientesPage() {
  const { usuario } = useSesion()
  const puedeCargar = usuario?.rol === 'administrador' || usuario?.rol === 'recepcion'
  const verHistoriaClinica = usuario?.rol === 'profesional' || usuario?.rol === 'administrador'
  const [parametros, setParametros] = useSearchParams()
  const idPedido =
    parametros.get('vista') === VISTA_HISTORIA_CLINICA ? idDePacienteDe(parametros.get('paciente')) : null
  const pedido = useFichaDePaciente(verHistoriaClinica ? idPedido : null)
  const pacienteNoEncontrado = idPedido !== null && (!verHistoriaClinica || pedido.isError)
  const [texto, setTexto] = useState('')
  const [buscado, setBuscado] = useState('')
  const [pagina, setPagina] = useState(0)
  const [filtro, setFiltro] = useState<FiltroDePacientes>('todos')
  const [abierto, setAbierto] = useState<PacienteAbierto | null>(null)
  const [altaAbierta, setAltaAbierta] = useState(false)
  const [aviso, setAviso] = useState('')
  const abiertoDesdeUrl: PacienteAbierto | null =
    verHistoriaClinica && idPedido !== null && pedido.data !== undefined
      ? { paciente: pedido.data, vista: VISTA_HISTORIA_CLINICA }
      : null
  const mostrado = abierto ?? abiertoDesdeUrl

  function cerrar() {
    setAbierto(null)
    if (idPedido !== null) {
      setParametros({}, { replace: true })
    }
  }

  function elegirFiltro(valor: FiltroDePacientes) {
    setFiltro(valor)
    setPagina(0)
  }

  useEffect(() => {
    const espera = window.setTimeout(() => {
      setBuscado(texto.trim())
      setPagina(0)
    }, ESPERA_DE_BUSQUEDA_MS)
    return () => window.clearTimeout(espera)
  }, [texto])

  const consulta = usePacientes(buscado, pagina, filtro)
  const total = consulta.data?.total ?? 0
  const paginas = Math.max(1, Math.ceil(total / TAMANO_DE_PAGINA))
  const indicadores = consulta.data?.indicadores

  return (
    <PanelLayout>
      <main className="mx-auto flex max-w-6xl flex-col gap-5 p-4 sm:p-6">
        <div className={`${CLASES_ENCABEZADO_FIJO} flex flex-col gap-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="text-2xl font-bold tracking-tight text-texto sm:text-3xl">Pacientes</h1>
              {consulta.data !== undefined && (
                <p aria-live="polite" className="text-sm font-medium text-texto-suave">
                  {total} {total === 1 ? 'paciente' : 'pacientes'}
                </p>
              )}
            </div>
            {puedeCargar && (
              <button type="button" onClick={() => setAltaAbierta(true)} className={CLASES_BOTON_PRIMARIO}>
                <IconoDeAccion tipo="mas" />
                Nuevo paciente
              </button>
            )}
          </div>
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <label className="flex flex-col gap-1 text-sm font-medium text-texto md:w-full md:max-w-md">
              <span className="sr-only">Buscar por nombre, apellido, DNI o email</span>
              <input
                type="search"
                value={texto}
                onChange={(evento) => setTexto(evento.target.value)}
                placeholder="Buscar por nombre, apellido, DNI o email"
                aria-label="Buscar por nombre, apellido, DNI o email"
                autoComplete="off"
                className={CLASES_CONTROL}
              />
            </label>
            <div role="group" aria-label="Filtrar pacientes" className="flex flex-wrap gap-2">
              {FILTROS.map((opcion) => {
                const elegido = filtro === opcion.valor
                return (
                  <button
                    key={opcion.valor}
                    type="button"
                    aria-pressed={elegido}
                    onClick={() => elegirFiltro(opcion.valor)}
                    className={`min-h-9 rounded-full border px-3.5 py-1 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-foco ${
                      elegido
                        ? 'border-marca-700 bg-marca-700 text-white dark:border-turquesa dark:bg-turquesa dark:text-medianoche'
                        : 'border-borde bg-tarjeta text-texto hover:border-acento hover:bg-tarjeta-hover'
                    }`}
                  >
                    {opcion.etiqueta}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {indicadores !== undefined && <TarjetasDeIndicadores indicadores={indicadores} />}

        <p className="text-sm text-texto-suave">
          {verHistoriaClinica
            ? 'Datos de contacto, historial de turnos (Ley 25.326) e historia clínica confidencial (Ley 26.529).'
            : 'Datos de contacto e historial de turnos (Ley 25.326). No es una ficha clínica.'}
        </p>

        <AvisoDeExito mensaje={aviso} />
        {pacienteNoEncontrado && <MensajeDeErrorBanner>No encontramos al paciente elegido.</MensajeDeErrorBanner>}

        {consulta.isPending && <p className="text-texto-suave">Cargando pacientes…</p>}
        {consulta.isError && (
          <MensajeDeErrorBanner>No pudimos cargar los pacientes. Probá de nuevo en unos minutos.</MensajeDeErrorBanner>
        )}
        {consulta.data !== undefined && consulta.data.pacientes.length === 0 && (
          <p className="rounded-xl border border-dashed border-borde p-6 text-center text-texto-suave">
            {buscado === '' && filtro === 'todos'
              ? 'Todavía no hay pacientes registrados.'
              : 'Ningún paciente coincide con la búsqueda.'}
          </p>
        )}

        {consulta.data !== undefined && consulta.data.pacientes.length > 0 && (
          <div className={CLASES_CONTENEDOR_DE_TABLA}>
            <table role="table" aria-label="Pacientes del consultorio" className="block w-full text-left text-sm md:table md:[&_td]:px-2.5 md:[&_th]:px-2.5">
              <thead className={CLASES_ENCABEZADO_DE_TABLA}>
                <tr role="row">
                  <th role="columnheader" scope="col" className={CLASES_CELDA_DE_ENCABEZADO}>Paciente</th>
                  <th role="columnheader" scope="col" className={CLASES_CELDA_DE_ENCABEZADO}>DNI</th>
                  <th role="columnheader" scope="col" className={CLASES_CELDA_DE_ENCABEZADO}>Contacto</th>
                  <th role="columnheader" scope="col" className={CLASES_CELDA_DE_ENCABEZADO}>Turnos</th>
                  <th role="columnheader" scope="col" className={CLASES_CELDA_DE_ENCABEZADO}>Ausencias</th>
                  <th role="columnheader" scope="col" className={CLASES_CELDA_DE_ENCABEZADO}>Acciones</th>
                </tr>
              </thead>
              <tbody className="flex flex-col gap-3 md:table-row-group">
                {consulta.data.pacientes.map((paciente) => {
                  const nombre = `${paciente.nombre} ${paciente.apellido}`
                  return (
                    <tr role="row" key={paciente.id} className={CLASES_FILA_DE_TABLA}>
                      <Celda etiqueta="Paciente">
                        <span className="inline-flex items-center gap-3">
                          <span
                            aria-hidden="true"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-marca-100 text-xs font-bold text-marca-800 ring-1 ring-marca-200 dark:bg-turquesa/15 dark:text-turquesa dark:ring-turquesa/30"
                          >
                            {iniciales(paciente)}
                          </span>
                          {/* En escritorio, una línea; solo un nombre excepcionalmente largo se recorta, con el completo en title. */}
                          <span title={nombre} className="min-w-0 font-semibold text-texto md:max-w-[9rem] md:truncate md:whitespace-nowrap">
                            {nombre}
                          </span>
                        </span>
                      </Celda>
                      <Celda etiqueta="DNI">
                        <span className="tabular-nums">{paciente.dni}</span>
                      </Celda>
                      <Celda etiqueta="Contacto">
                        <span className="flex min-w-0 flex-col gap-0.5">
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                            <IconoDeAccion tipo="telefono" className="h-3.5 w-3.5 text-texto-suave" />
                            <span className="sr-only">Teléfono: </span>
                            <span className="tabular-nums">{paciente.telefono}</span>
                          </span>
                          {paciente.email !== '' && (
                            <span className="inline-flex min-w-0 items-center gap-1.5">
                              <IconoDeAccion tipo="email" className="h-3.5 w-3.5 text-texto-suave" />
                              <span className="sr-only">Email: </span>
                              {/* Una línea limpia; solo un email excepcionalmente largo se recorta, con el completo en title. */}
                              <span title={paciente.email} className="min-w-0 max-w-[12rem] truncate text-texto-suave">
                                {paciente.email}
                              </span>
                            </span>
                          )}
                        </span>
                      </Celda>
                      <Celda etiqueta="Turnos">
                        <span className="tabular-nums">{paciente.turnos}</span>
                      </Celda>
                      <Celda etiqueta="Ausencias">
                        <span
                          className={`tabular-nums ${paciente.ausencias > 0 ? 'font-semibold text-rose-800 dark:text-rose-200' : ''}`}
                        >
                          {paciente.ausencias}
                        </span>
                      </Celda>
                      <Celda etiqueta="Acciones">
                        <span className="flex flex-wrap gap-1.5 md:flex-nowrap">
                          {verHistoriaClinica && (
                            <button
                              type="button"
                              aria-label={`Historia clínica de ${nombre}`}
                              onClick={() => setAbierto({ paciente, vista: VISTA_HISTORIA_CLINICA })}
                              className={CLASES_DE_ACCION.historia}
                            >
                              <IconoDeAccion tipo="historia" className="h-3.5 w-3.5" />
                              Historia clínica
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Ver ficha e historial de ${nombre}`}
                            onClick={() => setAbierto({ paciente, vista: 'ficha' })}
                            className={CLASES_DE_ACCION.ficha}
                          >
                            <IconoDeAccion tipo="ficha" className="h-3.5 w-3.5" />
                            Ficha
                          </button>
                          {puedeCargar && (
                            <>
                              <Link
                                to={`/panel/agenda/nuevo-turno?paciente=${paciente.id}`}
                                aria-label={`Agendar turno para ${nombre}`}
                                className={CLASES_DE_ACCION.agendar}
                              >
                                <IconoDeAccion tipo="agendar" className="h-3.5 w-3.5" />
                                Turno
                              </Link>
                              <Link
                                to={`/panel/lista-espera?paciente=${paciente.id}`}
                                aria-label={`A lista de espera — ${nombre}`}
                                className={CLASES_DE_ACCION.espera}
                              >
                                <IconoDeAccion tipo="espera" className="h-3.5 w-3.5" />
                                Lista de espera
                              </Link>
                            </>
                          )}
                        </span>
                      </Celda>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {consulta.data !== undefined && total > 0 && (
          <nav aria-label="Paginación de pacientes" className="flex items-center justify-between gap-3">
            <button
              type="button"
              aria-label="Página anterior"
              disabled={pagina === 0}
              onClick={() => setPagina((actual) => Math.max(0, actual - 1))}
              className={`${CLASES_BOTON_SECUNDARIO} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              Anterior
            </button>
            <p className="text-sm text-texto-suave">
              Página {pagina + 1} de {paginas}
            </p>
            <button
              type="button"
              aria-label="Página siguiente"
              disabled={pagina + 1 >= paginas}
              onClick={() => setPagina((actual) => actual + 1)}
              className={`${CLASES_BOTON_SECUNDARIO} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              Siguiente
            </button>
          </nav>
        )}
      </main>

      {mostrado !== null && (
        <FichaDePacienteDialogo
          key={`${mostrado.paciente.id}-${mostrado.vista}`}
          paciente={mostrado.paciente}
          puedeEditar={puedeCargar}
          conHistoriaClinica={verHistoriaClinica}
          vistaInicial={mostrado.vista}
          alCerrar={cerrar}
        />
      )}
      {altaAbierta && (
        <Dialogo titulo="Nuevo paciente" alCerrar={() => setAltaAbierta(false)}>
          <FormularioAltaDePaciente
            alGuardar={(paciente) => {
              setAltaAbierta(false)
              setAviso(`Paciente ${paciente.nombre} ${paciente.apellido} dado de alta`)
            }}
            alCancelar={() => setAltaAbierta(false)}
          />
        </Dialogo>
      )}
    </PanelLayout>
  )
}
