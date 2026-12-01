import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Isotipo, Logo } from '../../components/marca/Isotipo'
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
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Panel de marca (C-25): decorativo; el contenido accesible está en el formulario. */}
      <div
        aria-hidden="true"
        className="relative hidden overflow-hidden bg-linear-to-br from-marca-700 to-marca-900 p-12 text-white lg:flex lg:flex-col lg:justify-between"
      >
        <span className="inline-flex items-center gap-3 text-2xl font-bold tracking-tight">
          <Isotipo className="h-11 w-11 rounded-xl ring-2 ring-white/30" />
          DentaFlow
        </span>
        <div className="flex max-w-md flex-col gap-3">
          <p className="text-3xl leading-tight font-semibold">La agenda del consultorio, ordenada y sin superposiciones.</p>
          <p className="text-marca-100">Turnos online, confirmaciones por email y asistencia en un solo lugar.</p>
        </div>
        <p className="text-sm text-marca-100">Acceso exclusivo para el personal del consultorio.</p>
        <Isotipo className="pointer-events-none absolute -right-16 -bottom-16 h-72 w-72 opacity-10" />
      </div>

    <main className="mx-auto flex w-full max-w-sm flex-col justify-center gap-6 p-6">
      <div className="flex flex-col gap-4">
        <Link
          to="/"
          className="self-start rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-700 focus-visible:ring-offset-2"
        >
          <Logo />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-texto">Ingresar</h1>
          <p className="mt-1 text-sm text-slate-700">Acceso para el personal del consultorio.</p>
        </div>
      </div>

      <form onSubmit={enviar} noValidate className="flex flex-col gap-4 rounded-xl border border-borde bg-white p-5 shadow-sm">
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
            className="rounded-md border border-slate-500 px-3 py-2 text-base text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-700 aria-[invalid=true]:border-red-700"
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
            className="rounded-md border border-slate-500 px-3 py-2 text-base text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-700 aria-[invalid=true]:border-red-700"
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
          className="rounded-md bg-marca-700 px-4 py-2 font-semibold text-white hover:bg-marca-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-500"
        >
          {isSubmitting ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>
    </main>
    </div>
  )
}
