import { Link } from 'react-router-dom'
import { CLASES_BOTON_PRIMARIO, CLASES_BOTON_SECUNDARIO } from '../../components/formulario/estilos'
import { useTurnosDeAgenda, type EstadoTurno, type TurnoDeAgenda } from '../agenda/api'
import { fechaLarga, hoyEnConsultorio, rangoDeVista } from '../agenda/fechas'
import { BarraDelPanel } from './BarraDelPanel'
import { useSesion } from './contextoSesion'

interface Indicador {
  rotulo: string
  detalle: string
  /** Sin estado: todos los turnos vigentes del día (el backend ya excluye los cancelados). */
  estado?: EstadoTurno
  acento: string
}

const INDICADORES: Indicador[] = [
  { rotulo: 'Turnos de hoy', detalle: 'Sin contar cancelados', acento: 'border-t-marca-700' },
  { rotulo: 'Pendientes', detalle: 'Esperan la confirmación', estado: 'pendiente', acento: 'border-t-amber-500' },
  { rotulo: 'Confirmados', detalle: 'Confirmados por el paciente', estado: 'confirmado', acento: 'border-t-blue-600' },
  { rotulo: 'Asistencias', detalle: 'Ya registradas hoy', estado: 'asistio', acento: 'border-t-green-600' },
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
    <>
      <BarraDelPanel />
      <main className="mx-auto flex max-w-7xl flex-col gap-6 p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-texto">Panel</h1>
            <p className="text-slate-700">Resumen del {fechaLarga(hoy)}</p>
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

        <dl aria-label="Resumen de hoy" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {INDICADORES.map((indicador) => (
            <div
              key={indicador.rotulo}
              className={`flex flex-col gap-1 rounded-xl border border-borde border-t-4 bg-white p-4 shadow-sm ${indicador.acento}`}
            >
              <dt className="text-sm font-medium text-slate-700">{indicador.rotulo}</dt>
              <dd className="text-3xl font-bold tabular-nums text-texto">{valor(turnos, indicador.estado)}</dd>
              <dd className="text-xs text-slate-600">{indicador.detalle}</dd>
            </div>
          ))}
        </dl>

        {consulta.isError && (
          <p className="rounded-lg border border-amber-600 bg-amber-50 p-3 text-sm text-amber-900">
            No se pudo cargar el resumen de hoy. La agenda sigue disponible desde el menú.
          </p>
        )}
      </main>
    </>
  )
}
