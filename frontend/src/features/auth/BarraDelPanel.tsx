import { useState, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Logo } from '../../components/marca/Isotipo'
import { useSesion } from './contextoSesion'
import { NOMBRES_DE_ROL, type Rol } from './sesion'

interface Seccion {
  ruta: string
  nombre: string
  icono: ReactNode
  /** Roles que ven la sección; sin indicar, todos los roles internos. */
  roles?: Rol[]
  /** Si la sección tiene sub-rutas (pestañas), queda marcada como actual en todas ellas. */
  conSubrutas?: boolean
}

/** Íconos de trazo, decorativos: el nombre de la sección es el texto del enlace. */
function Icono({ d }: { d: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 shrink-0"
    >
      <path d={d} />
    </svg>
  )
}

/**
 * Secciones del panel interno (spec "Menú del panel según el rol"). Los changes que agreguen pantallas
 * suman su entrada acá; el backend igual verifica el rol en cada endpoint.
 */
const SECCIONES: Seccion[] = [
  { ruta: '/panel', nombre: 'Panel', icono: <Icono d="M4 13h6V4H4v9Zm0 7h6v-4H4v4Zm10 0h6v-9h-6v9Zm0-16v4h6V4h-6Z" /> },
  {
    ruta: '/panel/agenda',
    nombre: 'Agenda',
    icono: <Icono d="M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />,
  },
  {
    ruta: '/panel/lista-espera',
    nombre: 'Lista de espera',
    roles: ['administrador', 'recepcion'],
    icono: <Icono d="M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />,
  },
  { ruta: '/panel/ausentismo', nombre: 'Ausentismo', icono: <Icono d="M4 20V10m6 10V4m6 16v-7m4 7H3" /> },
  {
    ruta: '/panel/recursos',
    nombre: 'Recursos',
    conSubrutas: true,
    icono: <Icono d="M4 7h16M4 12h16M4 17h10" />,
  },
  {
    ruta: '/panel/usuarios',
    nombre: 'Usuarios',
    roles: ['administrador'],
    icono: <Icono d="M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1m17 0v-1a4 4 0 0 0-3-3.9M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm6-6.9a3.5 3.5 0 0 1 0 6.8" />,
  },
  // C-24: el manual es público y vive fuera del panel, pero el personal lo tiene a mano desde el menú.
  {
    ruta: '/manual',
    nombre: 'Manual',
    icono: <Icono d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Zm0 16a2 2 0 0 1 2-2h13v2" />,
  },
]

const ID_MENU = 'menu-del-panel'

function clasesDeEnlace({ isActive }: { isActive: boolean }): string {
  const base =
    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-700'
  return isActive
    ? `${base} bg-marca-50 font-semibold text-marca-800`
    : `${base} font-medium text-slate-700 hover:bg-superficie hover:text-texto`
}

/**
 * Layout del panel interno (C-25, design D3): barra lateral fija desde 1024 px con el menú de secciones y, arriba, la
 * cabecera con quién está ingresado, su rol y el cierre de sesión. En el celular el menú se despliega con "Menú". Cada
 * pantalla la renderiza antes de su `<main>`; el corrimiento del contenido lo hace `index.css` con `data-layout-panel`.
 */
export function BarraDelPanel() {
  const { usuario, cerrarSesion } = useSesion()
  const [menuAbierto, setMenuAbierto] = useState(false)
  if (usuario === null) {
    return null
  }
  const secciones = SECCIONES.filter((seccion) => seccion.roles === undefined || seccion.roles.includes(usuario.rol))

  return (
    <div data-layout-panel>
      <aside className="border-b border-borde bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:py-5">
          <Link
            to="/panel"
            className="rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-700 focus-visible:ring-offset-2"
          >
            <Logo />
          </Link>
          <button
            type="button"
            aria-expanded={menuAbierto}
            aria-controls={ID_MENU}
            onClick={() => setMenuAbierto((abierto) => !abierto)}
            className="inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-400 px-3 text-sm font-medium text-texto hover:bg-superficie focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-700 lg:hidden"
          >
            <Icono d={menuAbierto ? 'M6 6l12 12M18 6 6 18' : 'M4 7h16M4 12h16M4 17h16'} />
            Menú
          </button>
        </div>
        <nav
          id={ID_MENU}
          aria-label="Secciones del panel"
          className={`${menuAbierto ? 'flex' : 'hidden'} flex-col gap-1 px-3 pb-4 lg:flex lg:flex-1 lg:overflow-y-auto`}
        >
          {secciones.map((seccion) => (
            <NavLink
              key={seccion.ruta}
              to={seccion.ruta}
              end={seccion.conSubrutas !== true}
              className={clasesDeEnlace}
              onClick={() => setMenuAbierto(false)}
            >
              {seccion.icono}
              {seccion.nombre}
            </NavLink>
          ))}
        </nav>
        <p className="hidden px-4 py-4 text-xs text-slate-600 lg:block">Turnos online para tu consultorio</p>
      </aside>
      <header className="sticky top-0 z-20 border-b border-borde bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-end gap-3 px-4 py-2.5 text-sm sm:px-6">
          <span className="min-w-0 truncate text-texto">{usuario.email}</span>
          <span className="rounded-full bg-marca-50 px-2.5 py-0.5 font-medium text-marca-800 ring-1 ring-marca-200">
            {NOMBRES_DE_ROL[usuario.rol]}
          </span>
          <button
            type="button"
            onClick={cerrarSesion}
            className="rounded-md border border-slate-400 px-3 py-1 font-medium text-texto hover:bg-superficie focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-700"
          >
            Cerrar sesión
          </button>
        </div>
      </header>
    </div>
  )
}
