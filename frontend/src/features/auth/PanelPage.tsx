import { Link } from 'react-router-dom'
import { CLASES_BOTON_PRIMARIO, CLASES_BOTON_SECUNDARIO, CLASES_ENCABEZADO_FIJO } from '../../components/formulario/estilos'
import { useTurnosDeAgenda, type EstadoTurno, type TurnoDeAgenda } from '../agenda/api'
import { fechaLarga, hoyEnConsultorio, rangoDeVista } from '../agenda/fechas'
import { PanelLayout } from './PanelLayout'
import { useSesion } from './contextoSesion'

interface Indicador {
  rotulo: string
  detalle: string
  /** Sin estado: todos los turnos vigentes del día (el backend ya excluye los cancelados). */
  estado?: EstadoTurno
  /** Contenedor translúcido del ícono y color del ícono (decorativos: el rótulo es el texto). */
  claseIcono: string
  icono: string
}

const INDICADORES: Indicador[] = [
  {
    rotulo: 'Turnos de hoy',
    detalle: 'Sin contar cancelados',
    claseIcono: 'bg-teal-500/15 text-teal-600 dark:text-turquesa',
    icono: 'M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
  },
  {
    rotulo: 'Pendientes',
    detalle: 'Esperan la confirmación',
    estado: 'pendiente',
    claseIcono: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    icono: 'M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  },
  {
    rotulo: 'Confirmados',
    detalle: 'Confirmados por el paciente',
    estado: 'confirmado',
    claseIcono: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
    icono: 'M9 12.5 11 14.5 15.5 10M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  },
  {
    rotulo: 'Asistencias',
    detalle: 'Ya registradas hoy',
    estado: 'asistio',
    claseIcono: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    icono: 'M16 19v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1m8-9a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm5 3 2 2 3.5-3.5',
  },
]

function valor(turnos: TurnoDeAgenda[] | undefined, estado: EstadoTurno | undefined): string {
  if (turnos === undefined) {
    return '—'
  }
  return String(estado === undefined ? turnos.length : turnos.filter((turno) => turno.estado === estado).length)
}

/**
 * Tablero del panel (C-25, design D4): resumen de los turnos de hoy en hora del consultorio y accesos rápidos. Usa la
 * misma consulta que la agenda, así el profesional solo cuenta los suyos (lo fuerza el backend, C-11 D2).
 */
export function PanelPage() {
  const { usuario } = useSesion()
  const hoy = hoyEnConsultorio()
  const consulta = useTurnosDeAgenda(rangoDeVista('dia', hoy), {})
  const turnos = consulta.isError ? undefined : consulta.data
  const puedeCargar = usuario?.rol === 'administrador' || usuario?.rol === 'recepcion'

  return (
    <PanelLayout>
      <main className="mx-auto flex max-w-7xl flex-col gap-6 p-4 sm:p-6">
        <div className={`${CLASES_ENCABEZADO_FIJO} flex flex-wrap items-end justify-between gap-3`}>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-texto sm:text-3xl">Panel</h1>
            <p className="text-texto-suave">Resumen del {fechaLarga(hoy)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/panel/agenda" className={CLASES_BOTON_SECUNDARIO}>
              Ver la agenda
            </Link>
            {puedeCargar && (
              <Link to="/panel/agenda/nuevo-turno" className={CLASES_BOTON_PRIMARIO}>
                Cargar un turno
              </Link>
            )}
          </div>
        </div>

        <dl aria-label="Resumen de hoy" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {INDICADORES.map((indicador) => (
            <div
              key={indicador.rotulo}
              className="tarjeta-marca tarjeta-marca-elevable flex flex-col gap-1 rounded-2xl border border-borde bg-tarjeta p-5 shadow-[0_1px_2px_rgba(15,23,42,0.06),0_8px_24px_-12px_rgba(15,23,42,0.18)] hover:shadow-[0_1px_2px_rgba(15,23,42,0.06),0_14px_32px_-12px_rgba(15,23,42,0.25)] dark:shadow-[0_0_0_1px_rgba(45,212,191,0.04),0_10px_30px_-12px_rgba(0,0,0,0.6)]"
            >
              <dt className="pr-14 text-sm font-medium text-texto-suave">{indicador.rotulo}</dt>
              <dd className="mt-1 text-4xl leading-none font-bold tracking-tight tabular-nums text-texto">
                {valor(turnos, indicador.estado)}
              </dd>
              <dd className="text-xs text-texto-suave">{indicador.detalle}</dd>
              <span aria-hidden="true" className={`absolute top-5 right-5 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${indicador.claseIcono}`}>
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d={indicador.icono} />
                </svg>
              </span>
            </div>
          ))}
        </dl>

        {consulta.isError && (
          <p className="rounded-xl border border-amber-600 bg-amber-50 p-3 text-sm text-amber-900">
            No se pudo cargar el resumen de hoy. La agenda sigue disponible desde el menú.
          </p>
        )}
      </main>
    </PanelLayout>
  )
}
