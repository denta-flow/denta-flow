import { Link } from 'react-router-dom'
import { NOMBRES_DE_ESTADO, ESTADOS_TURNO, useTurnosDeAgenda } from '../agenda/api'
import { hoyEnConsultorio, rangoDeVista } from '../agenda/fechas'
import type { Rol } from '../auth/sesion'
import { accesosDe } from './catalogo'
import type { IntencionDelPanel } from './intenciones'
import { Cargando } from './RespuestasDelPaciente'

/**
 * Asistente operativo del panel (C-26, spec asistente-virtual): resumen de los turnos de hoy y accesos directos por
 * rol. El resumen usa la misma consulta que la agenda, así el backend aplica el filtro por rol (el profesional cuenta
 * solo los suyos).
 */

const ENLACE = 'font-semibold text-acento underline underline-offset-2 hover:text-acento-fuerte'

export function ResumenDeHoy() {
  const turnos = useTurnosDeAgenda(rangoDeVista('dia', hoyEnConsultorio()), {})
  return (
    <section aria-label="Turnos de hoy" className="rounded-xl border border-borde bg-tarjeta-suave p-3">
      <p className="text-xs font-semibold tracking-wide text-texto-suave uppercase">Turnos de hoy</p>
      {turnos.isPending && <Cargando texto="Contando los turnos de hoy…" />}
      {turnos.isError && <p>No pude traer la agenda de hoy.</p>}
      {turnos.data !== undefined && (
        <>
          <p className="text-2xl font-extrabold text-acento">{`${turnos.data.length} ${turnos.data.length === 1 ? 'turno' : 'turnos'}`}</p>
          <ul className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-sm">
            {ESTADOS_TURNO.map((estado) => {
              const cantidad = turnos.data.filter((turno) => turno.estado === estado).length
              return cantidad === 0 ? null : (
                <li key={estado} className="flex justify-between gap-2">
                  <span>{NOMBRES_DE_ESTADO[estado]}</span>
                  <span className="font-semibold">{cantidad}</span>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}

export function AccesosDirectos({ rol, alNavegar }: { rol: Rol; alNavegar: () => void }) {
  return (
    <nav aria-label="Accesos directos">
      <ul className="flex flex-wrap gap-2">
        {accesosDe(rol).map((acceso) => (
          <li key={acceso.ruta}>
            <Link
              to={acceso.ruta}
              onClick={alNavegar}
              className="inline-flex min-h-9 items-center rounded-full border border-marca-200 bg-marca-50/70 px-3 text-sm font-semibold text-acento-fuerte hover:border-acento focus:outline-none focus-visible:ring-2 focus-visible:ring-foco dark:border-turquesa/30 dark:bg-turquesa/10 dark:text-turquesa"
            >
              {acceso.texto}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function RespuestaDelPanel({ intencion, rol, alNavegar }: { intencion: IntencionDelPanel | null; rol: Rol; alNavegar: () => void }) {
  if (intencion === null) {
    return <p>No entendí. Probá con &quot;cargar un sobreturno&quot;, &quot;lista de espera&quot;, &quot;feriado&quot;, &quot;turnos de hoy&quot; o &quot;guía&quot;.</p>
  }
  if (intencion === 'resumen') {
    return <ResumenDeHoy />
  }
  const acceso = accesosDe(rol).find((item) => item.intencion === intencion)
  if (acceso === undefined) {
    return <p>Esa acción no está disponible para tu rol. Si la necesitás, pedísela al administrador.</p>
  }
  return (
    <p>
      Te llevo:{' '}
      <Link to={acceso.ruta} onClick={alNavegar} className={ENLACE}>
        {acceso.texto}
      </Link>
    </p>
  )
}
