import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { Campo } from '../../components/formulario/Campo'
import { CampoContrasena } from '../../components/formulario/CampoContrasena'
import { ariaDeError, CLASES_BOTON_PRIMARIO, CLASES_CONTROL, CLASES_TARJETA_DE_CUENTA } from '../../components/formulario/estilos'
import { IconoDeAccion } from '../../components/marca/IconoDeAccion'
import { ErrorApi } from '../../lib/apiClient'
import { leerErrorDeApi } from '../../lib/erroresApi'
import { solicitarAcceso } from './api'
import { LayoutDeCuenta } from './LayoutDeCuenta'
import { EnlaceAIngresar } from './RecuperarContrasenaPage'

const esquema = z
  .object({
    nombre: z.string().trim().min(1, 'Ingresá tu nombre').max(120, 'Máximo 120 caracteres'),
    email: z.string().trim().min(1, 'Ingresá tu email').email('El email no tiene un formato válido'),
    contrasena: z
      .string()
      .min(8, 'La contraseña debe tener al menos 8 caracteres')
      .max(72, 'La contraseña no puede superar los 72 caracteres'),
    repeticion: z.string().min(1, 'Repetí la contraseña'),
    rol: z.enum(['recepcion', 'profesional']),
  })
  .refine((datos) => datos.contrasena === datos.repeticion, {
    path: ['repeticion'],
    message: 'Las contraseñas no coinciden',
  })

type DatosFormulario = z.infer<typeof esquema>

const VOLVER = { ruta: '/ingresar', texto: 'Volver a ingresar' }

function mensajeDeError(error: unknown): string {
  if (error instanceof ErrorApi && error.status === 429) {
    return 'Hubo demasiados pedidos. Probá de nuevo en unos minutos.'
  }
  return leerErrorDeApi(error).general
}

/**
 * C-29, spec solicitud-acceso-personal: el paciente no necesita cuenta (va a reservar); el personal pide acceso con su
 * contraseña y el rol que necesita, y queda pendiente hasta que el administrador lo apruebe.
 */
export function SolicitarAccesoPage() {
  const [enviado, setEnviado] = useState<string | null>(null)
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DatosFormulario>({
    resolver: zodResolver(esquema),
    defaultValues: { nombre: '', email: '', contrasena: '', repeticion: '', rol: 'recepcion' },
  })

  const enviar = handleSubmit(async ({ nombre, email, contrasena, rol }) => {
    setErrorGeneral(null)
    try {
      const respuesta = await solicitarAcceso({ nombre: nombre.trim(), email: email.trim(), contrasena, rol })
      setEnviado(respuesta.mensaje)
    } catch (error) {
      setErrorGeneral(mensajeDeError(error))
    }
  })

  return (
    <LayoutDeCuenta
      titulo="Registrate o solicitá acceso"
      subtitulo="Cuentas para el equipo del consultorio."
      volverA={VOLVER}
    >
      <section
        aria-labelledby="titulo-paciente"
        className="flex flex-col gap-3 rounded-2xl border border-teal-200 bg-teal-50 p-5 text-teal-950 dark:border-turquesa/30 dark:bg-turquesa/10 dark:text-hielo"
      >
        <h2 id="titulo-paciente" className="text-base font-semibold">
          ¿Sos paciente?
        </h2>
        <p className="text-sm">
          Si sos paciente no necesitás crear cuenta: reservá tu turno online en segundos.
        </p>
        <Link to="/reservar" className={`${CLASES_BOTON_PRIMARIO} self-start no-underline`}>
          Reservar turno online
          <IconoDeAccion tipo="ir" />
        </Link>
      </section>

      {enviado !== null ? (
        <div className={CLASES_TARJETA_DE_CUENTA}>
          <p role="status" className="rounded-md border border-emerald-600 bg-emerald-50 p-3 text-sm text-emerald-900">
            {enviado} Te avisamos cuando el administrador active tu cuenta; después ingresás con tu email y la
            contraseña que elegiste.
          </p>
          <EnlaceAIngresar />
        </div>
      ) : (
        <form onSubmit={enviar} noValidate aria-labelledby="titulo-personal" className={CLASES_TARJETA_DE_CUENTA}>
          <div>
            <h2 id="titulo-personal" className="text-base font-semibold text-texto">
              Soy parte del equipo
            </h2>
            <p className="text-sm text-texto-suave">
              Tu cuenta queda pendiente hasta que el administrador del consultorio la active.
            </p>
          </div>
          {errorGeneral !== null && (
            <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-800">
              {errorGeneral}
            </p>
          )}
          <Campo id="solicitud-nombre" etiqueta="Nombre y apellido" error={errors.nombre?.message}>
            <input
              id="solicitud-nombre"
              type="text"
              autoComplete="name"
              className={`${CLASES_CONTROL} py-2.5`}
              {...ariaDeError('solicitud-nombre', errors.nombre?.message)}
              {...register('nombre')}
            />
          </Campo>
          <Campo id="solicitud-email" etiqueta="Email" error={errors.email?.message}>
            <input
              id="solicitud-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              className={`${CLASES_CONTROL} py-2.5`}
              {...ariaDeError('solicitud-email', errors.email?.message)}
              {...register('email')}
            />
          </Campo>
          <CampoContrasena
            id="solicitud-contrasena"
            etiqueta="Contraseña"
            autoComplete="new-password"
            error={errors.contrasena?.message}
            {...register('contrasena')}
          />
          <CampoContrasena
            id="solicitud-repeticion"
            etiqueta="Repetí la contraseña"
            autoComplete="new-password"
            error={errors.repeticion?.message}
            {...register('repeticion')}
          />
          <Campo id="solicitud-rol" etiqueta="Rol que necesitás" error={errors.rol?.message}>
            <select
              id="solicitud-rol"
              className={`${CLASES_CONTROL} py-2.5`}
              {...ariaDeError('solicitud-rol', errors.rol?.message)}
              {...register('rol')}
            >
              <option value="recepcion">Recepción</option>
              <option value="profesional">Profesional</option>
            </select>
          </Campo>
          <button type="submit" disabled={isSubmitting} className={`${CLASES_BOTON_PRIMARIO} py-2.5`}>
            {isSubmitting ? 'Enviando…' : 'Enviar solicitud'}
          </button>
        </form>
      )}
    </LayoutDeCuenta>
  )
}
