import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { Campo } from '../../components/formulario/Campo'
import { ariaDeError, CLASES_BOTON_PRIMARIO, CLASES_CONTROL, CLASES_TARJETA_DE_CUENTA } from '../../components/formulario/estilos'
import { ErrorApi } from '../../lib/apiClient'
import { recuperarContrasena } from './api'
import { LayoutDeCuenta } from './LayoutDeCuenta'

const esquema = z.object({
  email: z.string().trim().min(1, 'Ingresá tu email').email('El email no tiene un formato válido'),
})

type DatosFormulario = z.infer<typeof esquema>

const VOLVER = { ruta: '/ingresar', texto: 'Volver a ingresar' }

function mensajeDeError(error: unknown): string {
  if (error instanceof ErrorApi && error.status === 429) {
    return 'Hubo demasiados pedidos. Probá de nuevo en unos minutos.'
  }
  return 'No pudimos conectar con el servidor. Probá de nuevo.'
}

/**
 * C-29, spec recuperacion-contrasena: pide el enlace para restablecer la contraseña. La respuesta es siempre la misma,
 * exista o no el email, para no revelar qué cuentas existen.
 */
export function RecuperarContrasenaPage() {
  const [enviado, setEnviado] = useState<string | null>(null)
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DatosFormulario>({ resolver: zodResolver(esquema), defaultValues: { email: '' } })

  const enviar = handleSubmit(async ({ email }) => {
    setErrorGeneral(null)
    try {
      const respuesta = await recuperarContrasena(email)
      setEnviado(respuesta.mensaje)
    } catch (error) {
      setErrorGeneral(mensajeDeError(error))
    }
  })

  return (
    <LayoutDeCuenta
      titulo="Recuperar contraseña"
      subtitulo="Te enviamos por email un enlace para elegir una contraseña nueva."
      volverA={VOLVER}
    >
      {enviado !== null ? (
        <div className={CLASES_TARJETA_DE_CUENTA}>
          <p role="status" className="rounded-md border border-emerald-600 bg-emerald-50 p-3 text-sm text-emerald-900">
            {enviado}
          </p>
          <p className="text-sm text-texto-suave">
            El enlace vale por 60 minutos y sirve una sola vez. Si no lo ves, revisá la carpeta de spam.
          </p>
        </div>
      ) : (
        <form onSubmit={enviar} noValidate className={CLASES_TARJETA_DE_CUENTA}>
          {errorGeneral !== null && (
            <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-800">
              {errorGeneral}
            </p>
          )}
          <Campo id="email" etiqueta="Email" error={errors.email?.message}>
            <input
              id="email"
              type="email"
              autoComplete="username"
              inputMode="email"
              className={`${CLASES_CONTROL} py-2.5`}
              {...ariaDeError('email', errors.email?.message)}
              {...register('email')}
            />
          </Campo>
          <button type="submit" disabled={isSubmitting} className={`${CLASES_BOTON_PRIMARIO} py-2.5`}>
            {isSubmitting ? 'Enviando…' : 'Enviar enlace'}
          </button>
        </form>
      )}
    </LayoutDeCuenta>
  )
}

/** Enlace de vuelta al ingreso que usan las pantallas de cuenta como acción secundaria. */
export function EnlaceAIngresar({ texto = 'Ir a ingresar' }: { texto?: string }) {
  return (
    <Link to="/ingresar" className={`${CLASES_BOTON_PRIMARIO} py-2.5 no-underline`}>
      {texto}
    </Link>
  )
}
