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
import { fechaCorta, fechaDeInstante, horaEnConsultorio, hoyEnConsultorio } from '../agenda/fechas'
import { useGuardarEvolucion, type Evolucion, type TurnoAtendido } from './api'
import { esquemaEvolucion, type CamposDeEvolucion, type DatosDeEvolucion } from './esquemasHistoriaClinica'
import { etiquetaDePieza, GRUPOS_DE_PIEZAS } from './piezasDentales'

interface FormularioDeEvolucionProps {
  pacienteId: number
  /** Evolución propia a editar; sin ella, se registra una nueva. */
  evolucion?: Evolucion
  turnosAtendidos: TurnoAtendido[]
  alGuardar: () => void
  alCancelar: () => void
}

const TEXTOS: { nombre: keyof CamposDeEvolucion; etiqueta: string; filas: number }[] = [
  { nombre: 'diagnostico', etiqueta: 'Diagnóstico', filas: 2 },
  { nombre: 'tratamientoRealizado', etiqueta: 'Tratamiento realizado', filas: 3 },
  { nombre: 'indicacionesPostoperatorias', etiqueta: 'Indicaciones postoperatorias', filas: 2 },
  { nombre: 'observaciones', etiqueta: 'Comentarios clínicos', filas: 2 },
]

function descripcionDeTurno(turno: TurnoAtendido): string {
  return `${fechaCorta(fechaDeInstante(turno.inicio))} · ${horaEnConsultorio(turno.inicio)} — ${turno.prestacion}`
}

/**
 * Nueva evolución o edición de una propia (C-28; spec historia-clinica "Carga y edición desde la pantalla"): pieza FDI,
 * turno atendido opcional (completa la fecha), diagnóstico, tratamiento, indicaciones y comentarios. React Hook Form +
 * Zod con los límites del backend, que además verifica el turno y guarda la versión anterior al editar.
 */
export function FormularioDeEvolucion({
  pacienteId,
  evolucion,
  turnosAtendidos,
  alGuardar,
  alCancelar,
}: FormularioDeEvolucionProps) {
  const guardar = useGuardarEvolucion(pacienteId, evolucion?.id ?? null)
  const hoy = hoyEnConsultorio()
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<CamposDeEvolucion, unknown, DatosDeEvolucion>({
    resolver: zodResolver(esquemaEvolucion),
    defaultValues: {
      turnoId: evolucion?.turnoId == null ? '' : String(evolucion.turnoId),
      fechaAtencion: evolucion?.fechaAtencion ?? hoy,
      piezaDental: evolucion?.piezaDental ?? '',
      diagnostico: evolucion?.diagnostico ?? '',
      tratamientoRealizado: evolucion?.tratamientoRealizado ?? '',
      indicacionesPostoperatorias: evolucion?.indicacionesPostoperatorias ?? '',
      observaciones: evolucion?.observaciones ?? '',
    },
  })
  const prefijo = evolucion === undefined ? 'evolucion-nueva' : `evolucion-${evolucion.id}`
  const turnos =
    evolucion?.turnoId != null && !turnosAtendidos.some((turno) => turno.id === evolucion.turnoId)
      ? [...turnosAtendidos, { id: evolucion.turnoId, inicio: '', prestacion: '' }]
      : turnosAtendidos

  function enviar(datos: DatosDeEvolucion) {
    guardar.mutate(datos, {
      onSuccess: alGuardar,
      onError: (error) => setError('root', { message: leerErrorDeApi(error).general }),
    })
  }

  const idPieza = `${prefijo}-pieza`
  const idTurno = `${prefijo}-turno`
  const idFecha = `${prefijo}-fecha`
  const turnoRegistrado = register('turnoId')

  return (
    <form
      noValidate
      aria-label={evolucion === undefined ? 'Nueva evolución' : 'Editar evolución'}
      onSubmit={(evento) => void handleSubmit(enviar)(evento)}
      className="flex flex-col gap-3 rounded-xl border border-borde bg-tarjeta-suave p-3"
    >
      <div className="grid gap-3 sm:grid-cols-2 [&>*]:min-w-0">
        <Campo id={idPieza} etiqueta="Pieza dental" error={errors.piezaDental?.message}>
          <select
            id={idPieza}
            className={`${CLASES_CONTROL} w-full min-w-0 truncate`}
            {...ariaDeError(idPieza, errors.piezaDental?.message)}
            {...register('piezaDental')}
          >
            <option value="">Elegí una pieza</option>
            {GRUPOS_DE_PIEZAS.map((grupo) => (
              <optgroup key={grupo.nombre} label={grupo.nombre}>
                {grupo.piezas.map((pieza) => (
                  <option key={pieza} value={pieza}>
                    {etiquetaDePieza(pieza)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </Campo>
        <Campo id={idTurno} etiqueta="Turno atendido (opcional)">
          <select
            id={idTurno}
            className={`${CLASES_CONTROL} w-full min-w-0 truncate`}
            {...turnoRegistrado}
            onChange={(evento) => {
              void turnoRegistrado.onChange(evento)
              const elegido = turnos.find((turno) => String(turno.id) === evento.target.value)
              if (elegido !== undefined && elegido.inicio !== '') {
                setValue('fechaAtencion', fechaDeInstante(elegido.inicio), { shouldValidate: true })
              }
            }}
          >
            <option value="">Sin turno vinculado</option>
            {turnos.map((turno) => (
              <option key={turno.id} value={String(turno.id)}>
                {turno.inicio === '' ? `Turno ${turno.id}` : descripcionDeTurno(turno)}
              </option>
            ))}
          </select>
        </Campo>
      </div>
      <Campo id={idFecha} etiqueta="Fecha de atención" error={errors.fechaAtencion?.message}>
        <input
          id={idFecha}
          type="date"
          max={hoy}
          className={`${CLASES_CONTROL} sm:max-w-xs`}
          {...ariaDeError(idFecha, errors.fechaAtencion?.message)}
          {...register('fechaAtencion')}
        />
      </Campo>
      {TEXTOS.map((campo) => {
        const id = `${prefijo}-${campo.nombre}`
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
          {guardar.isPending ? 'Guardando…' : 'Guardar evolución'}
        </button>
      </div>
    </form>
  )
}
