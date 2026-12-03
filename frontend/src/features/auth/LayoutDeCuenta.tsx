import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CLASES_ACCION_PILL } from '../../components/formulario/estilos'
import { IconoDeAccion } from '../../components/marca/IconoDeAccion'
import { IsotipoDentaFlow, LogoDentaFlow, NombreDentaFlow } from '../../components/marca/LogoDentaFlow'
import { ThemeToggle } from '../../components/marca/ThemeToggle'

interface LayoutDeCuentaProps {
  titulo: string
  subtitulo: string
  /** Destino y texto de la pill superior: el inicio en `/ingresar`, el ingreso en las pantallas de cuenta (C-29). */
  volverA?: { ruta: string; texto: string }
  children: ReactNode
}

/**
 * Disposición de las pantallas públicas de cuenta del personal (ingreso, recuperación y solicitud de acceso; C-25 y
 * C-29): columna de marca decorativa en escritorio y el contenido mobile-first, con el selector de tema.
 */
export function LayoutDeCuenta({
  titulo,
  subtitulo,
  volverA = { ruta: '/', texto: 'Volver al inicio' },
  children,
}: LayoutDeCuentaProps) {
  return (
    <div className="grid min-h-screen bg-superficie lg:grid-cols-2">
      {/* Columna de marca (C-25): decorativa; el contenido accesible está en el formulario. */}
      <div
        aria-hidden="true"
        className="relative hidden overflow-hidden bg-medianoche p-12 text-hielo lg:flex lg:flex-col lg:justify-between"
      >
        <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-turquesa/15 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 -bottom-24 h-96 w-96 rounded-full bg-marca-600/20 blur-3xl" />
        <span className="relative inline-flex items-center gap-3">
          <IsotipoDentaFlow className="h-11 w-11" />
          <NombreDentaFlow className="text-3xl font-extrabold" sobreOscuro />
        </span>
        <div className="relative flex flex-col items-start gap-8">
          <IsotipoDentaFlow
            sinFondo
            className="h-56 w-56 drop-shadow-[0_0_40px_rgba(45,212,191,0.45)] xl:h-64 xl:w-64"
          />
          <div className="flex max-w-md flex-col gap-3">
            <p className="text-3xl leading-tight font-semibold">
              La agenda del consultorio, ordenada y sin superposiciones.
            </p>
            <p className="text-niebla">
              Turnos online, confirmaciones por email, asistencia y lista de espera en un solo panel.
            </p>
          </div>
        </div>
        <p className="relative text-sm text-niebla">Acceso exclusivo para el personal del consultorio.</p>
      </div>

      <main className="relative mx-auto flex w-full max-w-md flex-col justify-center gap-6 p-6 pt-20 sm:p-10 sm:pt-20">
        <div className="absolute top-4 right-4 flex items-center gap-2">
          <Link to={volverA.ruta} className={CLASES_ACCION_PILL}>
            <IconoDeAccion tipo="volver" />
            {volverA.texto}
          </Link>
          <ThemeToggle />
        </div>
        <div className="flex flex-col gap-5">
          <Link
            to="/"
            className="self-start rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2"
          >
            <LogoDentaFlow claseTexto="text-2xl font-extrabold" claseIsotipo="h-10 w-10" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-texto">{titulo}</h1>
            <p className="mt-1 text-sm text-texto-suave">{subtitulo}</p>
          </div>
        </div>
        {children}
      </main>
    </div>
  )
}
