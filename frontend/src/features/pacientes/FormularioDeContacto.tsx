import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Campo } from '../../components/formulario/Campo'
import {
  ariaDeError,
  CLASES_BOTON_PRIMARIO,
  CLASES_BOTON_SECUNDARIO,
  CLASES_CONTROL,
} from '../../components/formulario/estilos'
import { leerErrorDeApi } from '../../lib/erroresApi'
import { useEditarContacto, type FichaDePaciente } from './api'
import { esquemaContacto, type DatosContacto } from './esquemaContacto'

interface FormularioDeContactoProps {
  ficha: FichaDePaciente
  alGuardar: () => void
  alCancelar: () => void
}

const CAMPOS: { nombre: keyof DatosContacto; etiqueta: string; tipo: string; autocompletar: string }[] = [
  { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'text', autocompletar: 'off' },
  { nombre: 'apellido', etiqueta: 'Apellido', tipo: 'text', autocompletar: 'off' },
  { nombre: 'telefono', etiqueta: 'Teléfono', tipo: 'tel', autocompletar: 'off' },
  { nombre: 'email', etiqueta: 'Email', tipo: 'email', autocompletar: 'off' },
]

/**
 * Edición del contacto del paciente (C-27; spec panel-pacientes "Edición del contacto"), solo para administrador y
 * recepción. React Hook Form + Zod con las reglas del alta; los errores del backend se muestran por campo sin repetir el
 * valor enviado. El DNI no se edita.
 */
export function FormularioDeContacto({ ficha, alGuardar, alCancelar }: FormularioDeContactoProps) {
  const editar = useEditarContacto(ficha.id)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<DatosContacto>({
    resolver: zodResolver(esquemaContacto),
    defaultValues: { nombre: ficha.nombre, apellido: ficha.apellido, telefono: ficha.telefono, email: ficha.email },
  })

  function guardar(datos: DatosContacto) {
    editar.mutate(datos, {
      onSuccess: alGuardar,
      onError: (error) => {
        const { campos, general } = leerErrorDeApi(error)
        const conCampo = CAMPOS.filter((campo) => campos[campo.nombre] !== undefined)
        conCampo.forEach((campo) => setError(campo.nombre, { message: campos[campo.nombre] }))
        if (conCampo.length === 0) {
          setError('root', { message: general })
        }
      },
    })
  }

  return (
    <form noValidate onSubmit={(evento) => void handleSubmit(guardar)(evento)} className="flex flex-col gap-3">
      <p className="text-sm text-texto-suave">El DNI no se puede cambiar.</p>
      {CAMPOS.map((campo) => {
        const id = `contacto-${campo.nombre}`
        const error = errors[campo.nombre]?.message
        return (
          <Campo key={campo.nombre} id={id} etiqueta={campo.etiqueta} error={error}>
            <input
              id={id}
              type={campo.tipo}
              autoComplete={campo.autocompletar}
              className={CLASES_CONTROL}
              {...ariaDeError(id, error)}
              {...register(campo.nombre)}
            />
          </Campo>
        )
      })}
      {errors.root?.message !== undefined && (
        <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-800">
          {errors.root.message}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={alCancelar} className={CLASES_BOTON_SECUNDARIO}>
          Cancelar
        </button>
        <button type="submit" disabled={editar.isPending} className={CLASES_BOTON_PRIMARIO}>
          {editar.isPending ? 'Guardando…' : 'Guardar contacto'}
        </button>
      </div>
    </form>
  )
}
