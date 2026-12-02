import { Link } from 'react-router-dom'
import { CLASES_ACCION_PILL } from '../../components/formulario/estilos'
import { IconoDeAccion } from '../../components/marca/IconoDeAccion'
import { BotonVolverArriba } from '../../components/marca/BotonVolverArriba'
import { LogoDentaFlow } from '../../components/marca/LogoDentaFlow'
import { ThemeToggle } from '../../components/marca/ThemeToggle'
import { useSesion } from '../auth/contextoSesion'
import { ManualAdministrador } from './ManualAdministrador'
import { ManualPaciente } from './ManualPaciente'
import { ManualProfesional } from './ManualProfesional'
import { ManualRecepcion } from './ManualRecepcion'
import { CLASES_ENLACE } from './piezas'

const ACTORES = [
  { id: 'paciente', nombre: 'Paciente', para: 'reservar, confirmar, cancelar o reprogramar' },
  { id: 'recepcion', nombre: 'Recepción', para: 'agenda, turnos, asistencia y WhatsApp' },
  { id: 'profesional', nombre: 'Profesional', para: 'tu agenda y la asistencia de tus pacientes' },
  { id: 'administrador', nombre: 'Administrador', para: 'recursos, usuarios, auditoría y parámetros' },
] as const

/**
 * Manual de uso público (C-24, US-034; spec manual-publico). Se monta en `/manual` fuera de RutaProtegida: no
 * pide sesión ni token y no llama a la API. Contenido estático por actor, mobile-first y WCAG 2.1 AA (design D2-D5).
 */
export function ManualPage() {
  const { usuario } = useSesion()

  return (
    <div className="min-h-screen bg-tarjeta text-slate-900">
      <header className="sticky top-0 z-30 border-b border-borde bg-tarjeta/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <LogoDentaFlow claseTexto="text-xl font-extrabold" claseIsotipo="h-9 w-9" />
          <div className="flex items-center gap-3">
          {usuario === null ? (
            <Link to="/" className={CLASES_ACCION_PILL}>
              <IconoDeAccion tipo="volver" />
              Volver al inicio
            </Link>
          ) : (
            <Link to="/panel" className={CLASES_ACCION_PILL}>
              <IconoDeAccion tipo="volver" />
              Volver al panel
            </Link>
          )}
          <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl px-4 py-8">
        <h1 className="text-3xl font-bold break-words text-slate-900">DentaFlow — Manual de Uso</h1>
        <p className="mt-3 text-base text-slate-800">
          DentaFlow es el sistema de turnos online del consultorio. Esta guía muestra, paso a paso, cómo usar cada
          función según quién seas. Todos los nombres, documentos, teléfonos y emails de los ejemplos y de las capturas
          son ficticios.
        </p>

        <nav id="indice" aria-label="Índice del manual" className="mt-6 scroll-mt-4 rounded-2xl border border-borde bg-tarjeta p-5 shadow-sm">
          <p className="font-semibold text-slate-900">¿Quién sos?</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {ACTORES.map((actor) => (
              <li key={actor.id}>
                <a href={`#${actor.id}`} className={CLASES_ENLACE}>
                  {actor.nombre}
                </a>
                <span className="block text-sm text-slate-700">{actor.para}</span>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-10 flex flex-col gap-12">
          <ManualPaciente />
          <ManualRecepcion />
          <ManualProfesional />
          <ManualAdministrador />
        </div>
      </main>
      <BotonVolverArriba />
    </div>
  )
}
