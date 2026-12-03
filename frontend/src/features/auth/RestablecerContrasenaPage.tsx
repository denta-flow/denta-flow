import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { CampoContrasena } from '../../components/formulario/CampoContrasena'
import { CLASES_BOTON_PRIMARIO, CLASES_TARJETA_DE_CUENTA } from '../../components/formulario/estilos'
import { leerErrorDeApi } from '../../lib/erroresApi'
import { restablecerContrasena } from './api'
import { LayoutDeCuenta } from './LayoutDeCuenta'
import { EnlaceAIngresar } from './RecuperarContrasenaPage'

const esquema = z
  .object({
    contrasena: z
      .string()
      .min(8, 'La contraseña debe tener al menos 8 caracteres')
      .max(72, 'La contraseña no puede superar los 72 caracteres'),
    repeticion: z.string().min(1, 'Repetí la contraseña'),
  })
  .refine((datos) => datos.contrasena === datos.repeticion, {
    path: ['repeticion'],
    message: 'Las contraseñas no coinciden',
  })

type DatosFormulario = z.infer<typeof esquema>

const VOLVER = { ruta: '/ingresar', texto: 'Volver a ingresar' }
const ENLACE_INVALIDO = 'El enlace no es válido o venció. Pedí uno nuevo.'

function EnlaceNuevo() {
  return (
    <Link
      to="/recuperar-contrasena"
      className="self-start rounded font-medium text-acento-fuerte underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-foco dark:text-turquesa"
    >
      Pedir un enlace nuevo
    </Link>
  )
}

/**
 * C-29, spec recuperacion-contrasena: elige la contraseña nueva con el token del enlace. El token viaja en el cuerpo
 * del POST; al terminar, las sesiones abiertas antes dejan de valer.
 */
export function RestablecerContrasenaPage() {
  const [parametros] = useSearchParams()
  const token = parametros.get('token')?.trim() ?? ''
  const [listo, setListo] = useState(false)
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DatosFormulario>({ resolver: zodResolver(esquema), defaultValues: { contrasena: '', repeticion: '' } })

  const enviar = handleSubmit(async ({ contrasena }) => {
    setErrorGeneral(null)
    try {
      await restablecerContrasena(token, contrasena)
      setListo(true)
    } catch (error) {
      setErrorGeneral(leerErrorDeApi(error).general)
    }
  })

  return (
    <LayoutDeCuenta
      titulo="Elegí una contraseña nueva"
      subtitulo="Entre 8 y 72 caracteres. Al guardarla se cierran las sesiones abiertas."
      volverA={VOLVER}
    >
      {token === '' ? (
        <div className={CLASES_TARJETA_DE_CUENTA}>
          <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-800">
            {ENLACE_INVALIDO}
          </p>
          <EnlaceNuevo />
        </div>
      ) : listo ? (
        <div className={CLASES_TARJETA_DE_CUENTA}>
          <p role="status" className="rounded-md border border-emerald-600 bg-emerald-50 p-3 text-sm text-emerald-900">
            Listo: tu contraseña cambió. Ya podés ingresar con la nueva.
          </p>
          <EnlaceAIngresar />
        </div>
      ) : (
        <form onSubmit={enviar} noValidate className={CLASES_TARJETA_DE_CUENTA}>
          {errorGeneral !== null && (
            <div className="flex flex-col gap-2">
              <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-800">
                {errorGeneral}
              </p>
              <EnlaceNuevo />
            </div>
          )}
          <CampoContrasena
            id="contrasena-nueva"
            etiqueta="Contraseña nueva"
            autoComplete="new-password"
            error={errors.contrasena?.message}
            {...register('contrasena')}
          />
          <CampoContrasena
            id="contrasena-repeticion"
            etiqueta="Repetí la contraseña"
            autoComplete="new-password"
            error={errors.repeticion?.message}
            {...register('repeticion')}
          />
          <button type="submit" disabled={isSubmitting} className={`${CLASES_BOTON_PRIMARIO} py-2.5`}>
            {isSubmitting ? 'Guardando…' : 'Guardar contraseña'}
          </button>
        </form>
      )}
    </LayoutDeCuenta>
  )
}
