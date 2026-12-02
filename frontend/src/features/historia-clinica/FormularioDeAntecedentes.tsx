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
import { useGuardarAntecedentes, type Antecedentes } from './api'
import { esquemaAntecedentes, type CamposDeAntecedentes, type DatosDeAntecedentes } from './esquemasHistoriaClinica'

interface FormularioDeAntecedentesProps {
  pacienteId: number
  antecedentes: Antecedentes | null
  alGuardar: () => void
  alCancelar: () => void
}

const CAMPOS: { nombre: keyof CamposDeAntecedentes; etiqueta: string; filas: number }[] = [
  { nombre: 'alergias', etiqueta: 'Alergias', filas: 2 },
  { nombre: 'medicacionActual', etiqueta: 'Medicación actual', filas: 2 },
  { nombre: 'antecedentesMedicos', etiqueta: 'Antecedentes médicos', filas: 3 },
  { nombre: 'observacionesGenerales', etiqueta: 'Observaciones generales', filas: 3 },
]

/**
 * Antecedentes clínicos y alertas médicas (C-28; spec historia-clinica "Carga y edición desde la pantalla"). Solo para
 * el profesional que atendió al paciente; el backend guarda la versión anterior (historia inalterable).
 */
export function FormularioDeAntecedentes({ pacienteId, antecedentes, alGuardar, alCancelar }: FormularioDeAntecedentesProps) {
  const guardar = useGuardarAntecedentes(pacienteId)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CamposDeAntecedentes, unknown, DatosDeAntecedentes>({
    resolver: zodResolver(esquemaAntecedentes),
    defaultValues: {
      alergias: antecedentes?.alergias ?? '',
      medicacionActual: antecedentes?.medicacionActual ?? '',
      antecedentesMedicos: antecedentes?.antecedentesMedicos ?? '',
      observacionesGenerales: antecedentes?.observacionesGenerales ?? '',
    },
  })

  function enviar(datos: DatosDeAntecedentes) {
    guardar.mutate(datos, {
      onSuccess: alGuardar,
      onError: (error) => setError('root', { message: leerErrorDeApi(error).general }),
    })
  }

  return (
    <form
      noValidate
      aria-label="Antecedentes clínicos"
      onSubmit={(evento) => void handleSubmit(enviar)(evento)}
      className="flex flex-col gap-3"
    >
      {CAMPOS.map((campo) => {
        const id = `antecedentes-${campo.nombre}`
        const error = errors[campo.nombre]?.message
        return (
          <Campo key={campo.nombre} id={id} etiqueta={campo.etiqueta} error={error}>
            <textarea
              id={id}
              rows={campo.filas}
              className={CLASES_CONTROL}
              {...ariaDeError(id, error)}
              {...register(campo.nombre)}
            />
          </Campo>
        )
      })}
      {errors.root?.message !== undefined && (
        <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">
          {errors.root.message}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={alCancelar} className={CLASES_BOTON_SECUNDARIO}>
          Cancelar
        </button>
        <button type="submit" disabled={guardar.isPending} className={CLASES_BOTON_PRIMARIO}>
          {guardar.isPending ? 'Guardando…' : 'Guardar antecedentes'}
        </button>
      </div>
    </form>
  )
}
