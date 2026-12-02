import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { CLASES_ACCION_PILL } from '../../components/formulario/estilos'
import { IconoDeAccion } from '../../components/marca/IconoDeAccion'
import { IsotipoDentaFlow, LogoDentaFlow, NombreDentaFlow } from '../../components/marca/LogoDentaFlow'
import { ThemeToggle } from '../../components/marca/ThemeToggle'
import { ErrorApi } from '../../lib/apiClient'
import { useSesion } from './contextoSesion'

const esquema = z.object({
  email: z.string().trim().min(1, 'Ingresá tu email').email('El email no tiene un formato válido'),
  contrasena: z.string().min(1, 'Ingresá tu contraseña'),
})

type DatosFormulario = z.infer<typeof esquema>

interface EstadoNavegacion {
  desde?: string
}

function mensajeDeError(error: unknown): string {
  if (error instanceof ErrorApi && error.status === 401) {
    return 'Email o contraseña incorrectos'
  }
  if (error instanceof ErrorApi && error.status === 429) {
    return 'Hubo demasiados intentos de ingreso. Probá de nuevo en unos minutos.'
  }
  return 'No pudimos conectar con el servidor. Probá de nuevo.'
}

/** Pantalla de ingreso del personal (spec "Pantalla de ingreso"): mobile-first y WCAG 2.1 AA. */
export function IngresarPage() {
  const { usuario, ingresar } = useSesion()
  const navigate = useNavigate()
  const location = useLocation()
  const desde = (location.state as EstadoNavegacion | null)?.desde ?? '/panel'
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DatosFormulario>({ resolver: zodResolver(esquema), defaultValues: { email: '', contrasena: '' } })

  if (usuario !== null && !isSubmitting) {
    return <Navigate to={desde} replace />
  }

  const enviar = handleSubmit(async (datos) => {
    setErrorGeneral(null)
    try {
      await ingresar(datos)
      navigate(desde, { replace: true })
    } catch (error) {
      setErrorGeneral(mensajeDeError(error))
    }
  })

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

    <main className="relative mx-auto flex w-full max-w-md flex-col justify-center gap-6 p-6 sm:p-10">
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <Link to="/" className={CLASES_ACCION_PILL}>
          <IconoDeAccion tipo="volver" />
          Volver al inicio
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
          <h1 className="text-3xl font-bold tracking-tight text-texto">Ingresar</h1>
          <p className="mt-1 text-sm text-texto-suave">Acceso para el personal del consultorio.</p>
        </div>
      </div>

      <form
        onSubmit={enviar}
        noValidate
        className="tarjeta-marca flex flex-col gap-4 rounded-2xl border border-borde bg-tarjeta p-6 shadow-[0_1px_2px_rgba(15,23,42,0.06),0_12px_32px_-16px_rgba(15,23,42,0.25)] dark:shadow-[0_12px_40px_-16px_rgba(0,0,0,0.7)]"
      >
        {errorGeneral !== null && (
          <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-800">
            {errorGeneral}
          </p>
        )}

        <div className="flex flex-col gap-1">
          <label htmlFor="email" className="text-sm font-medium text-slate-900">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            inputMode="email"
            aria-invalid={errors.email ? 'true' : 'false'}
            aria-describedby={errors.email ? 'email-error' : undefined}
            className="rounded-lg border border-slate-500 bg-tarjeta px-3 py-2.5 text-base text-texto shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-foco aria-[invalid=true]:border-red-700"
            {...register('email')}
          />
          {errors.email && (
            <p id="email-error" className="text-sm text-red-800">
              {errors.email.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="contrasena" className="text-sm font-medium text-slate-900">
            Contraseña
          </label>
          <input
            id="contrasena"
            type="password"
            autoComplete="current-password"
            aria-invalid={errors.contrasena ? 'true' : 'false'}
            aria-describedby={errors.contrasena ? 'contrasena-error' : undefined}
            className="rounded-lg border border-slate-500 bg-tarjeta px-3 py-2.5 text-base text-texto shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-foco aria-[invalid=true]:border-red-700"
            {...register('contrasena')}
          />
          {errors.contrasena && (
            <p id="contrasena-error" className="text-sm text-red-800">
              {errors.contrasena.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="boton-marca rounded-lg bg-marca-700 px-4 py-2.5 font-semibold text-white hover:bg-marca-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-500"
        >
          {isSubmitting ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>
    </main>
    </div>
  )
}
