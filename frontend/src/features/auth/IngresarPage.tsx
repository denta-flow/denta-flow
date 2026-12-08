import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { CampoContrasena } from '../../components/formulario/CampoContrasena'
import { ErrorApi } from '../../lib/apiClient'
import { leerErrorDeApi } from '../../lib/erroresApi'
import { useSesion } from './contextoSesion'
import { CLASES_TARJETA_DE_CUENTA } from '../../components/formulario/estilos'
import { LayoutDeCuenta } from './LayoutDeCuenta'

const esquema = z.object({
  email: z.string().trim().min(1, 'Ingresá tu email').email('El email no tiene un formato válido'),
  contrasena: z.string().min(1, 'Ingresá tu contraseña'),
  recordar: z.boolean(),
})

type DatosFormulario = z.infer<typeof esquema>

interface EstadoNavegacion {
  desde?: string
}

/** C-29 (design D6): solo el email, nunca la contraseña, en el almacenamiento del navegador. */
const CLAVE_EMAIL_RECORDADO = 'dentaflow.email-recordado'

function emailRecordado(): string {
  try {
    return localStorage.getItem(CLAVE_EMAIL_RECORDADO) ?? ''
  } catch {
    return ''
  }
}

function recordarEmail(recordar: boolean, email: string) {
  try {
    if (recordar) {
      localStorage.setItem(CLAVE_EMAIL_RECORDADO, email)
    } else {
      localStorage.removeItem(CLAVE_EMAIL_RECORDADO)
    }
  } catch {
    // Sin almacenamiento disponible (modo privado estricto): el ingreso sigue igual.
  }
}

function mensajeDeError(error: unknown): string {
  if (error instanceof ErrorApi && error.status === 401) {
    return 'Email o contraseña incorrectos'
  }
  if (error instanceof ErrorApi && error.status === 403) {
    // C-32: contraseña correcta pero el email está pendiente de verificación.
    const detalle = leerErrorDeApi(error).general
    return detalle !== '' ? detalle : 'Tenés que confirmar tu email antes de ingresar.'
  }
  if (error instanceof ErrorApi && error.status === 429) {
    return 'Hubo demasiados intentos de ingreso. Probá de nuevo en unos minutos.'
  }
  return 'No pudimos conectar con el servidor. Probá de nuevo.'
}

const CLASES_ENLACE =
  'rounded font-medium text-acento-fuerte underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-foco dark:text-turquesa'

/**
 * Pantalla de ingreso del personal (spec "Pantalla de ingreso"): mobile-first y WCAG 2.1 AA. C-29: mostrar u ocultar
 * la contraseña, recordar el email, aviso de Bloq Mayús y accesos a recuperar la contraseña y a solicitar acceso.
 */
export function IngresarPage() {
  const { usuario, ingresar } = useSesion()
  const navigate = useNavigate()
  const location = useLocation()
  const desde = (location.state as EstadoNavegacion | null)?.desde ?? '/panel'
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [recordado] = useState(emailRecordado)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DatosFormulario>({
    resolver: zodResolver(esquema),
    defaultValues: { email: recordado, contrasena: '', recordar: recordado !== '' },
  })

  if (usuario !== null && !isSubmitting) {
    return <Navigate to={desde} replace />
  }

  const enviar = handleSubmit(async ({ email, contrasena, recordar }) => {
    setErrorGeneral(null)
    recordarEmail(recordar, email.trim())
    try {
      await ingresar({ email, contrasena })
      navigate(desde, { replace: true })
    } catch (error) {
      setErrorGeneral(mensajeDeError(error))
    }
  })

  return (
    <LayoutDeCuenta titulo="Ingresar" subtitulo="Acceso para el personal del consultorio.">
      <form onSubmit={enviar} noValidate className={CLASES_TARJETA_DE_CUENTA}>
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

        <CampoContrasena
          id="contrasena"
          etiqueta="Contraseña"
          autoComplete="current-password"
          error={errors.contrasena?.message}
          {...register('contrasena')}
        />

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-texto">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-500 accent-marca-700 focus-visible:ring-2 focus-visible:ring-foco"
              {...register('recordar')}
            />
            Recordar mi email
          </label>
          <Link to="/recuperar-contrasena" className={CLASES_ENLACE}>
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="boton-marca rounded-lg bg-marca-700 px-4 py-2.5 font-semibold text-white hover:bg-marca-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-500"
        >
          {isSubmitting ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>

      <p className="text-center text-sm text-texto-suave">
        ¿No tenés cuenta?{' '}
        <Link to="/solicitar-acceso" className={CLASES_ENLACE}>
          Registrate o solicitá acceso
        </Link>
      </p>
    </LayoutDeCuenta>
  )
}
