import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useCambiarEmail, type UsuarioGestionado } from './api'
import { ErrorApi } from '../../lib/apiClient'
import { leerErrorDeApi } from '../../lib/erroresApi'
import { Campo } from '../../components/formulario/Campo'
import { CLASES_BOTON_PRIMARIO, CLASES_BOTON_SECUNDARIO, CLASES_CONTROL, ariaDeError } from '../../components/formulario/estilos'

const esquema = z.object({
  email: z.string().trim().min(1, 'Ingresá el email').email('Ingresá un email válido').max(254, 'Máximo 254 caracteres'),
})

type DatosFormulario = z.infer<typeof esquema>

interface FormularioCambioEmailProps {
  usuario: UsuarioGestionado
  alTerminar: (mensaje: string) => void
  alCancelar: () => void
}

/**
 * C-32: cambio del email de otro usuario. El email nuevo queda pendiente de verificación y recibe el correo; un 409
 * (email en uso) se muestra junto al campo sin perder lo cargado.
 */
export function FormularioCambioEmail({ usuario, alTerminar, alCancelar }: FormularioCambioEmailProps) {
  const cambiar = useCambiarEmail()
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DatosFormulario>({ resolver: zodResolver(esquema), defaultValues: { email: usuario.email } })

  const enviar = handleSubmit(async ({ email }) => {
    setErrorGeneral(null)
    try {
      const actualizado = await cambiar.mutateAsync({ id: usuario.id, email })
      alTerminar(
        actualizado.emailVerificado
          ? 'El email no cambió'
          : 'Email actualizado: queda pendiente de verificación y le enviamos el correo',
      )
    } catch (error) {
      const { campos, general } = leerErrorDeApi(error)
      if (error instanceof ErrorApi && (error.status === 409 || campos.email !== undefined)) {
        setError('email', { message: campos.email ?? general }, { shouldFocus: true })
        return
      }
      setErrorGeneral(general)
    }
  })

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      {errorGeneral !== null && (
        <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-800">
          {errorGeneral}
        </p>
      )}
      <p className="text-sm text-texto-suave">
        El email nuevo queda pendiente de verificación y sus sesiones abiertas se cierran.
      </p>
      <Campo id="cambio-email" etiqueta="Email nuevo" error={errors.email?.message}>
        <input
          id="cambio-email"
          type="email"
          autoComplete="off"
          className={CLASES_CONTROL}
          {...ariaDeError('cambio-email', errors.email?.message)}
          {...register('email')}
        />
      </Campo>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={alCancelar} className={CLASES_BOTON_SECUNDARIO}>
          Cancelar
        </button>
        <button type="submit" disabled={isSubmitting} className={CLASES_BOTON_PRIMARIO}>
          {isSubmitting ? 'Guardando…' : 'Guardar email'}
        </button>
      </div>
    </form>
  )
}
