import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { EstadoBadge } from '../../components/badge/EstadoBadge'
import { TONO_DE_ROL } from '../../components/badge/tonos'
import { LogoDentaFlow, NombreDentaFlow } from '../../components/marca/LogoDentaFlow'
import { ThemeToggle } from '../../components/marca/ThemeToggle'
import { useSesion } from './contextoSesion'
import { NOMBRES_DE_ROL, type Rol } from './sesion'

/** C-28: grupos del menú, en orden, con su subtítulo. */
const GRUPOS = [
  { id: 'gestion-diaria', nombre: 'Gestión diaria' },
  { id: 'clinica-y-equipo', nombre: 'Clínica y equipo' },
  { id: 'ayuda', nombre: 'Ayuda' },
] as const

type GrupoDeSeccion = (typeof GRUPOS)[number]['id']

interface Seccion {
  grupo: GrupoDeSeccion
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
 * suman su entrada acá, con su grupo (C-28); el backend igual verifica el rol en cada endpoint.
 */
const SECCIONES: Seccion[] = [
  { grupo: 'gestion-diaria', ruta: '/panel', nombre: 'Panel', icono: <Icono d="M4 13h6V4H4v9Zm0 7h6v-4H4v4Zm10 0h6v-9h-6v9Zm0-16v4h6V4h-6Z" /> },
  {
    grupo: 'gestion-diaria',
    ruta: '/panel/agenda',
    nombre: 'Agenda',
    icono: <Icono d="M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />,
  },
  // C-27: pacientes e historial de atención, para los tres roles (el backend limita al profesional a los suyos).
  // C-28: ícono de ficha clínica (portapapeles con una cruz), porque la sección ya no es solo alta de pacientes.
  {
    grupo: 'gestion-diaria',
    ruta: '/panel/pacientes',
    nombre: 'Pacientes',
    icono: <Icono d="M9 4H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2M9 4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V4Zm3 7v6m-3-3h6" />,
  },
  {
    grupo: 'gestion-diaria',
    ruta: '/panel/lista-espera',
    nombre: 'Lista de espera',
    roles: ['administrador', 'recepcion'],
    icono: <Icono d="M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />,
  },
  { grupo: 'gestion-diaria', ruta: '/panel/ausentismo', nombre: 'Ausentismo', icono: <Icono d="M4 20V10m6 10V4m6 16v-7m4 7H3" /> },
  {
    grupo: 'clinica-y-equipo',
    ruta: '/panel/recursos',
    nombre: 'Recursos',
    conSubrutas: true,
    icono: <Icono d="M4 7h16M4 12h16M4 17h10" />,
  },
  // C-26: configuración clínica, solo del administrador.
  {
    grupo: 'clinica-y-equipo',
    ruta: '/panel/horarios',
    nombre: 'Horarios y bloqueos',
    roles: ['administrador'],
    icono: <Icono d="M12 7v5l3 2M4 4h4M6 2v4m10-2h4m-2-2v4M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z" />,
  },
  {
    grupo: 'clinica-y-equipo',
    ruta: '/panel/usuarios',
    nombre: 'Usuarios',
    roles: ['administrador'],
    icono: <Icono d="M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1m17 0v-1a4 4 0 0 0-3-3.9M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm6-6.9a3.5 3.5 0 0 1 0 6.8" />,
  },
  {
    grupo: 'clinica-y-equipo',
    ruta: '/panel/configuracion',
    nombre: 'Configuración',
    roles: ['administrador'],
    icono: <Icono d="M10.3 4.3a1.7 1.7 0 0 1 3.4 0l.2 1a1.7 1.7 0 0 0 2.5 1l.9-.5a1.7 1.7 0 0 1 2.4 2.4l-.5.9a1.7 1.7 0 0 0 1 2.5l1 .2a1.7 1.7 0 0 1 0 3.4l-1 .2a1.7 1.7 0 0 0-1 2.5l.5.9a1.7 1.7 0 0 1-2.4 2.4l-.9-.5a1.7 1.7 0 0 0-2.5 1l-.2 1a1.7 1.7 0 0 1-3.4 0l-.2-1a1.7 1.7 0 0 0-2.5-1l-.9.5a1.7 1.7 0 0 1-2.4-2.4l.5-.9a1.7 1.7 0 0 0-1-2.5l-1-.2a1.7 1.7 0 0 1 0-3.4l1-.2a1.7 1.7 0 0 0 1-2.5l-.5-.9a1.7 1.7 0 0 1 2.4-2.4l.9.5a1.7 1.7 0 0 0 2.5-1l.2-1ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />,
  },
  // C-24: el manual es público y vive fuera del panel, pero el personal lo tiene a mano desde el menú.
  // C-28: se muestra como "Guía interactiva", con un libro abierto.
  {
    grupo: 'ayuda',
    ruta: '/manual',
    nombre: 'Guía interactiva',
    icono: <Icono d="M12 6.5C10.5 5 8 4.5 3 4.5v14c5 0 7.5.5 9 2m0-14c1.5-1.5 4-2 9-2v14c-5 0-7.5.5-9 2m0-14v14" />,
  },
]

const ID_MENU = 'menu-del-panel'

/** Sobre la barra lateral azul medianoche: el ítem actual lleva un indicador turquesa a la izquierda. */
function clasesDeEnlace({ isActive }: { isActive: boolean }): string {
  const base =
    'relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-turquesa'
  return isActive
    ? `${base} bg-turquesa/10 font-semibold text-turquesa before:absolute before:inset-y-1.5 before:-left-3 before:w-1 before:rounded-r-full before:bg-turquesa before:shadow-[0_0_12px_rgba(45,212,191,0.8)]`
    : `${base} font-medium text-niebla hover:bg-white/5 hover:text-hielo`
}

/**
 * En el celular la barra (logo, menú y cabecera) queda fija arriba; su alto va a `--alto-barra-panel` para que los
 * encabezados sticky de cada pantalla se apoyen justo debajo. En escritorio el contenido scrollea en su propio
 * contenedor y la variable no se usa (`lg:top-0`).
 */
function useAltoDeLaBarra(barra: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const elemento = barra.current
    if (elemento === null || typeof ResizeObserver === 'undefined') {
      return
    }
    const raiz = document.documentElement
    const observador = new ResizeObserver(() => {
      raiz.style.setProperty('--alto-barra-panel', `${elemento.offsetHeight}px`)
    })
    observador.observe(elemento)
    return () => {
      observador.disconnect()
      raiz.style.removeProperty('--alto-barra-panel')
    }
  }, [barra])
}

/**
 * Layout del panel interno (C-25, design D3): barra lateral fija desde 1024 px con el menú de secciones y, arriba, la
 * cabecera con quién está ingresado, su rol y el cierre de sesión. En el celular el menú se despliega con "Menú". Cada
 * pantalla la renderiza antes de su `<main>`; el corrimiento del contenido lo hace `index.css` con `data-layout-panel`.
 */
export function BarraDelPanel() {
  const { usuario, cerrarSesion } = useSesion()
  const [menuAbierto, setMenuAbierto] = useState(false)
  const barra = useRef<HTMLDivElement>(null)
  useAltoDeLaBarra(barra)
  if (usuario === null) {
    return null
  }
  const secciones = SECCIONES.filter((seccion) => seccion.roles === undefined || seccion.roles.includes(usuario.rol))
  // C-28: un grupo sin secciones para el rol no se muestra.
  const grupos = GRUPOS.map((grupo) => ({
    ...grupo,
    secciones: secciones.filter((seccion) => seccion.grupo === grupo.id),
  })).filter((grupo) => grupo.secciones.length > 0)

  return (
    <div ref={barra} data-layout-panel className="sticky top-0 z-30 lg:static">
      <aside className="bg-medianoche text-hielo lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-medianoche-linea">
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:px-5 lg:py-6">
          <Link
            to="/panel"
            className="rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-turquesa"
          >
            <LogoDentaFlow claseTexto="text-xl font-extrabold" claseIsotipo="h-10 w-10" sobreOscuro />
          </Link>
          <button
            type="button"
            aria-expanded={menuAbierto}
            aria-controls={ID_MENU}
            onClick={() => setMenuAbierto((abierto) => !abierto)}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/15 px-3 text-sm font-medium text-hielo hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-turquesa lg:hidden"
          >
            <Icono d={menuAbierto ? 'M6 6l12 12M18 6 6 18' : 'M4 7h16M4 12h16M4 17h16'} />
            Menú
          </button>
        </div>
        <nav
          id={ID_MENU}
          aria-label="Secciones del panel"
          className={`${menuAbierto ? 'flex' : 'hidden'} flex-col gap-3 px-3 pb-4 lg:flex lg:flex-1 lg:overflow-y-auto`}
        >
          {grupos.map((grupo, indice) => (
            <div
              key={grupo.id}
              role="group"
              aria-labelledby={`grupo-menu-${grupo.id}`}
              className={`flex flex-col gap-1 ${indice > 0 ? 'border-t border-white/10 pt-3' : ''}`}
            >
              <p
                id={`grupo-menu-${grupo.id}`}
                className="px-3 pb-1 text-[0.68rem] font-semibold tracking-widest text-niebla/80 uppercase"
              >
                {grupo.nombre}
              </p>
              {grupo.secciones.map((seccion) => (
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
            </div>
          ))}
        </nav>
        <div className="hidden border-t border-medianoche-linea px-5 py-4 lg:block">
          <p className="text-xs">
            <NombreDentaFlow className="font-bold" sobreOscuro />
          </p>
          <p className="text-xs text-niebla">Turnos online para tu consultorio</p>
        </div>
      </aside>
      <header className="border-b border-borde bg-tarjeta/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-end gap-3 px-4 py-3 text-sm sm:px-6">
          <span className="min-w-0 truncate font-medium text-texto">{usuario.email}</span>
          <EstadoBadge tono={TONO_DE_ROL[usuario.rol]} className="font-semibold">
            {NOMBRES_DE_ROL[usuario.rol]}
          </EstadoBadge>
          <ThemeToggle />
          <button
            type="button"
            onClick={cerrarSesion}
            className="inline-flex h-10 items-center rounded-lg border border-borde bg-tarjeta px-3 font-medium text-texto shadow-sm hover:bg-tarjeta-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-foco"
          >
            Cerrar sesión
          </button>
        </div>
      </header>
    </div>
  )
}
