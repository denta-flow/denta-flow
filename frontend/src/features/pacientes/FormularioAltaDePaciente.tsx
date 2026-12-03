import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Campo } from '../../components/formulario/Campo'
import {
  ariaDeError,
  CLASES_BOTON_PRIMARIO,
  CLASES_BOTON_SECUNDARIO,
  CLASES_CONTROL,
} from '../../components/formulario/estilos'
import { leerErrorDeApi } from '../../lib/erroresApi'
import { useAltaDePaciente, type PacienteDelPanel } from './api'
import { esquemaContacto } from './esquemaContacto'

/** DNI argentino como lo guarda el backend: 7 u 8 dígitos, sin puntos, espacios ni guiones. */
const SEPARADORES_DE_DNI = /[.\s-]/g

const esquemaAlta = esquemaContacto.extend({
  dni: z
    .string()
    .trim()
    .min(1, 'Ingresá el DNI')
    .transform((valor) => valor.replace(SEPARADORES_DE_DNI, ''))
    .refine((valor) => /^\d{7,8}$/.test(valor), { message: 'El DNI debe tener 7 u 8 dígitos' }),
})

type EntradaAlta = z.input<typeof esquemaAlta>
type DatosAlta = z.output<typeof esquemaAlta>

const CAMPOS: { nombre: keyof EntradaAlta; etiqueta: string; tipo: string; modo?: 'numeric' | 'tel' | 'email' }[] = [
  { nombre: 'dni', etiqueta: 'DNI', tipo: 'text', modo: 'numeric' },
  { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'text' },
  { nombre: 'apellido', etiqueta: 'Apellido', tipo: 'text' },
  { nombre: 'telefono', etiqueta: 'Teléfono', tipo: 'tel', modo: 'tel' },
  { nombre: 'email', etiqueta: 'Email', tipo: 'email', modo: 'email' },
]

interface FormularioAltaDePacienteProps {
  alGuardar: (paciente: PacienteDelPanel) => void
  alCancelar: () => void
}

/**
 * Alta de paciente desde la sección Pacientes (C-29, design D8), solo para administrador y recepción. Mismas reglas
 * del contacto (C-27) más el DNI; un DNI ya registrado responde 409 y se muestra junto al DNI, sin repetir datos.
 */
export function FormularioAltaDePaciente({ alGuardar, alCancelar }: FormularioAltaDePacienteProps) {
  const alta = useAltaDePaciente()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EntradaAlta, unknown, DatosAlta>({
    resolver: zodResolver(esquemaAlta),
    defaultValues: { dni: '', nombre: '', apellido: '', telefono: '', email: '' },
  })

  function guardar(datos: DatosAlta) {
    alta.mutate(
      {
        dni: datos.dni,
        nombre: datos.nombre,
        apellido: datos.apellido,
        telefono: datos.telefono,
        email: datos.email,
      },
      {
        onSuccess: alGuardar,
        onError: (error) => {
          const { campos, general } = leerErrorDeApi(error)
          const conCampo = CAMPOS.filter((campo) => campos[campo.nombre] !== undefined)
          conCampo.forEach((campo) => setError(campo.nombre, { message: campos[campo.nombre] }))
          if (conCampo.length > 0) {
            return
          }
          if (/DNI/.test(general)) {
            setError('dni', { message: general }, { shouldFocus: true })
          } else {
            setError('root', { message: general })
          }
        },
      },
    )
  }

  return (
    <form noValidate onSubmit={(evento) => void handleSubmit(guardar)(evento)} className="flex flex-col gap-3">
      <p className="text-sm text-texto-suave">
        Datos personales (Ley 25.326): cargá solo lo necesario para dar turnos y avisar.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {CAMPOS.map((campo) => {
          const id = `alta-${campo.nombre}`
          const error = errors[campo.nombre]?.message
          return (
            <div key={campo.nombre} className={campo.nombre === 'email' ? 'sm:col-span-2' : undefined}>
              <Campo id={id} etiqueta={campo.etiqueta} error={error}>
                <input
                  id={id}
                  type={campo.tipo}
                  inputMode={campo.modo}
                  autoComplete="off"
                  className={`${CLASES_CONTROL} w-full`}
                  {...ariaDeError(id, error)}
                  {...register(campo.nombre)}
                />
              </Campo>
            </div>
          )
        })}
      </div>
      {errors.root?.message !== undefined && (
        <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-800">
          {errors.root.message}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={alCancelar} className={CLASES_BOTON_SECUNDARIO}>
          Cancelar
        </button>
        <button type="submit" disabled={alta.isPending} className={CLASES_BOTON_PRIMARIO}>
          {alta.isPending ? 'Guardando…' : 'Dar de alta'}
        </button>
      </div>
    </form>
  )
}
