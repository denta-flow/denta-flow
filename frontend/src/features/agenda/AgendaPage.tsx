import { Link, useSearchParams } from 'react-router-dom'
import { useState } from 'react'
import { CLASES_BOTON_PRIMARIO, CLASES_BOTON_SECUNDARIO, CLASES_ENCABEZADO_FIJO } from '../../components/formulario/estilos'
import { ErrorApi } from '../../lib/apiClient'
import { PanelLayout } from '../auth/PanelLayout'
import { useSesion } from '../auth/contextoSesion'
import { useTurnosDeAgenda, type FiltrosAgenda, type TurnoDeAgenda } from './api'
import { fechaLarga, hoyEnConsultorio, rangoDeVista, tituloDeSemana, type Vista } from './fechas'
import { FiltroRapidoDeTurnos } from './FiltroRapidoDeTurnos'
import { filtrarTurnos, type EstadoDelFiltroRapido } from './filtroRapido'
import { FiltrosDeAgenda } from './FiltrosDeAgenda'
import { NavegacionDeFecha } from './NavegacionDeFecha'
import { ProximosTurnos } from './ProximosTurnos'
import { normalizarParametros, parametrosDeAgenda } from './parametros'
import { VistaDiaria } from './VistaDiaria'
import { VistaSemanal } from './VistaSemanal'

function anuncio(vista: Vista, fecha: string, cantidad: number): string {
  const turnos = cantidad === 1 ? '1 turno' : `${cantidad} turnos`
  if (vista === 'dia') {
    return `${turnos} el ${fechaLarga(fecha)}`
  }
  return `${turnos} en la ${tituloDeSemana(fecha).replace('Semana', 'semana')}`
}

/**
 * Sección Agenda del panel (US-020, US-023; spec agenda-interna). La vista, la fecha y los filtros viven en
 * la URL (design D5). Para el rol profesional no se envía `profesionalId`: el backend lo fuerza (design D2).
 */
export function AgendaPage() {
  const { usuario } = useSesion()
  const [params, setParams] = useSearchParams()
  const hoy = hoyEnConsultorio()
  const { vista, fecha, filtros } = normalizarParametros(params, hoy)
  const esProfesional = usuario?.rol === 'profesional'
  const filtrosDeConsulta: FiltrosAgenda = esProfesional ? { ...filtros, profesionalId: undefined } : filtros
  const consulta = useTurnosDeAgenda(rangoDeVista(vista, fecha), filtrosDeConsulta)
  // C-25 (D13): filtro rápido local sobre los turnos ya cargados; no cambia la URL ni la consulta.
  const [textoRapido, setTextoRapido] = useState('')
  const [estadoRapido, setEstadoRapido] = useState<EstadoDelFiltroRapido>('todos')

  function cambiar(cambio: { vista?: Vista; fecha?: string; filtros?: FiltrosAgenda }) {
    setParams(parametrosDeAgenda({ vista, fecha, filtros, ...cambio }))
  }

  const cargados = consulta.data
  const visibles = cargados === undefined ? undefined : filtrarTurnos(cargados, textoRapido, estadoRapido)
  const filtrando = textoRapido.trim() !== '' || estadoRapido !== 'todos'

  function limpiarFiltroRapido() {
    setTextoRapido('')
    setEstadoRapido('todos')
  }

  return (
    <PanelLayout>
      <main className="mx-auto flex max-w-7xl flex-col gap-4 p-4 sm:p-6">
        {/* C-25: título, fechas y filtros quedan a la vista al desplazarse. */}
        <div className={`${CLASES_ENCABEZADO_FIJO} flex flex-col gap-3 max-lg:static`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-texto sm:text-3xl">{esProfesional ? 'Mi agenda' : 'Agenda'}</h1>
            {!esProfesional && (
              <Link to="/panel/agenda/nuevo-turno" className={CLASES_BOTON_PRIMARIO}>
                Nuevo turno
              </Link>
            )}
          </div>
          <NavegacionDeFecha vista={vista} fecha={fecha} hoy={hoy} alCambiar={cambiar} />
          <FiltrosDeAgenda
            filtros={esProfesional ? filtrosDeConsulta : filtros}
            conProfesional={!esProfesional}
            alCambiar={(nuevos) => cambiar({ filtros: nuevos })}
          />
          {cargados !== undefined && cargados.length > 0 && (
            <FiltroRapidoDeTurnos
              turnos={cargados}
              texto={textoRapido}
              estado={estadoRapido}
              alCambiarTexto={setTextoRapido}
              alCambiarEstado={setEstadoRapido}
            />
          )}
        </div>
        {filtrando && cargados !== undefined && visibles !== undefined && (
          <p className="text-sm text-texto-suave">{`Mostrando ${visibles.length} de ${cargados.length} turnos`}</p>
        )}
        <p role="status" aria-live="polite" className="sr-only">
          {consulta.data !== undefined && !consulta.isPlaceholderData ? anuncio(vista, fecha, consulta.data.length) : ''}
        </p>
        {vista === 'dia' && !consulta.isError && (
          <ProximosTurnos
            fecha={fecha}
            filtros={filtrosDeConsulta}
            diaVacio={cargados !== undefined && cargados.length === 0 && !consulta.isPlaceholderData}
            alElegir={(elegida) => cambiar({ fecha: elegida })}
          />
        )}
        {filtrando && visibles !== undefined && visibles.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-slate-400 bg-tarjeta p-6">
            <p className="text-texto">Ningún turno coincide con la búsqueda</p>
            <button type="button" onClick={limpiarFiltroRapido} className={CLASES_BOTON_SECUNDARIO}>
              Limpiar la búsqueda
            </button>
          </div>
        ) : (
        <Contenido
          vista={vista}
          fecha={fecha}
          hoy={hoy}
          turnos={visibles}
          error={consulta.isError ? consulta.error : null}
          alReintentar={() => void consulta.refetch()}
        />
        )}
      </main>
    </PanelLayout>
  )
}

interface ContenidoProps {
  vista: Vista
  fecha: string
  hoy: string
  turnos: TurnoDeAgenda[] | undefined
  error: Error | null
  alReintentar: () => void
}

function Contenido({ vista, fecha, hoy, turnos, error, alReintentar }: ContenidoProps) {
  if (error !== null) {
    const sinPermiso = error instanceof ErrorApi && error.status === 403
    return (
      <div role="alert" className="flex flex-col items-start gap-3 rounded-md border border-red-700 bg-red-50 p-4 text-red-800">
        <p>{sinPermiso ? 'No tenés permiso para ver esta agenda.' : 'No se pudo cargar la agenda.'}</p>
        {!sinPermiso && (
          <button type="button" onClick={alReintentar} className={CLASES_BOTON_SECUNDARIO}>
            Reintentar
          </button>
        )}
      </div>
    )
  }
  if (turnos === undefined) {
    return <p className="text-slate-700">Cargando la agenda…</p>
  }
  return vista === 'dia' ? (
    <VistaDiaria fecha={fecha} turnos={turnos} />
  ) : (
    <VistaSemanal fecha={fecha} hoy={hoy} turnos={turnos} />
  )
}
