import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MensajeDeErrorBanner } from '../../components/badge/BannerDeAviso'
import {
  CLASES_ACCION,
  CLASES_BOTON_SECUNDARIO,
  CLASES_CELDA_DE_ENCABEZADO,
  CLASES_CONTENEDOR_DE_TABLA,
  CLASES_CONTROL,
  CLASES_ENCABEZADO_DE_TABLA,
  CLASES_ENCABEZADO_FIJO,
  CLASES_FILA_DE_TABLA,
} from '../../components/formulario/estilos'
import { Celda } from '../../components/tabla/Celda'
import { PanelLayout } from '../auth/PanelLayout'
import { useSesion } from '../auth/contextoSesion'
import { idDePacienteDe, useFichaDePaciente, usePacientes, TAMANO_DE_PAGINA, type PacienteDelPanel } from './api'
import { FichaDePacienteDialogo, type VistaDelPaciente } from './FichaDePacienteDialogo'

/** Espera desde la última tecla antes de buscar, para no pedir una página por letra. */
const ESPERA_DE_BUSQUEDA_MS = 300

/** Vista que abre la agenda (C-28): `/panel/pacientes?paciente=<id>&vista=historia-clinica`. */
const VISTA_HISTORIA_CLINICA = 'historia-clinica'

interface PacienteAbierto {
  paciente: Pick<PacienteDelPanel, 'id' | 'nombre' | 'apellido'>
  vista: VistaDelPaciente
}

/**
 * Sección Pacientes del panel (C-27; spec panel-pacientes). Buscador instantáneo, contador y paginación; por fila, la
 * ficha con el historial y, para administrador y recepción, accesos que precargan al paciente por id (nunca el DNI en
 * la URL, design D2). El backend limita al profesional a sus propios pacientes.
 *
 * C-28: profesional y administrador tienen además "Historia clínica" por fila y la pueden abrir directo con
 * `?paciente=<id>&vista=historia-clinica` (desde la agenda). Recepción nunca la ve (spec historia-clinica).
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
  const [abierto, setAbierto] = useState<PacienteAbierto | null>(null)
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

  useEffect(() => {
    const espera = window.setTimeout(() => {
      setBuscado(texto.trim())
      setPagina(0)
    }, ESPERA_DE_BUSQUEDA_MS)
    return () => window.clearTimeout(espera)
  }, [texto])

  const consulta = usePacientes(buscado, pagina)
  const total = consulta.data?.total ?? 0
  const paginas = Math.max(1, Math.ceil(total / TAMANO_DE_PAGINA))

  return (
    <PanelLayout>
      <main className="mx-auto flex max-w-6xl flex-col gap-5 p-4 sm:p-6">
        <div className={`${CLASES_ENCABEZADO_FIJO} flex flex-col gap-3`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-texto sm:text-3xl">Pacientes</h1>
            {consulta.data !== undefined && (
              <p aria-live="polite" className="text-sm font-medium text-texto-suave">
                {total} {total === 1 ? 'paciente' : 'pacientes'}
              </p>
            )}
          </div>
          <label className="flex flex-col gap-1 text-sm font-medium text-texto sm:max-w-md">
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
        </div>

        <p className="text-sm text-texto-suave">
          {verHistoriaClinica
            ? 'Datos de contacto, historial de turnos (Ley 25.326) e historia clínica confidencial (Ley 26.529).'
            : 'Datos de contacto e historial de turnos (Ley 25.326). No es una ficha clínica.'}
        </p>

        {pacienteNoEncontrado && <MensajeDeErrorBanner>No encontramos al paciente elegido.</MensajeDeErrorBanner>}

        {consulta.isPending && <p className="text-texto-suave">Cargando pacientes…</p>}
        {consulta.isError && (
          <MensajeDeErrorBanner>No pudimos cargar los pacientes. Probá de nuevo en unos minutos.</MensajeDeErrorBanner>
        )}
        {consulta.data !== undefined && consulta.data.pacientes.length === 0 && (
          <p className="rounded-xl border border-dashed border-borde p-6 text-center text-texto-suave">
            {buscado === '' ? 'Todavía no hay pacientes registrados.' : 'Ningún paciente coincide con la búsqueda.'}
          </p>
        )}

        {consulta.data !== undefined && consulta.data.pacientes.length > 0 && (
          <div className={CLASES_CONTENEDOR_DE_TABLA}>
            <table role="table" aria-label="Pacientes del consultorio" className="w-full text-left text-sm md:table">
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
                        <span className="font-semibold text-texto">{nombre}</span>
                      </Celda>
                      <Celda etiqueta="DNI">
                        <span className="tabular-nums">{paciente.dni}</span>
                      </Celda>
                      <Celda etiqueta="Contacto">
                        <span className="flex flex-col">
                          <span className="tabular-nums">{paciente.telefono}</span>
                          <span className="break-all text-texto-suave">{paciente.email}</span>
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
                        <span className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            aria-label={`Ver ficha e historial de ${nombre}`}
                            onClick={() => setAbierto({ paciente, vista: 'ficha' })}
                            className={CLASES_ACCION}
                          >
                            Ver ficha e historial
                          </button>
                          {verHistoriaClinica && (
                            <button
                              type="button"
                              aria-label={`Historia clínica de ${nombre}`}
                              onClick={() => setAbierto({ paciente, vista: VISTA_HISTORIA_CLINICA })}
                              className={CLASES_ACCION}
                            >
                              Historia clínica
                            </button>
                          )}
                          {puedeCargar && (
                            <>
                              <Link
                                to={`/panel/agenda/nuevo-turno?paciente=${paciente.id}`}
                                aria-label={`Agendar turno para ${nombre}`}
                                className={`${CLASES_ACCION} no-underline`}
                              >
                                Agendar turno
                              </Link>
                              <Link
                                to={`/panel/lista-espera?paciente=${paciente.id}`}
                                aria-label={`A lista de espera — ${nombre}`}
                                className={`${CLASES_ACCION} no-underline`}
                              >
                                A lista de espera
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
    </PanelLayout>
  )
}
