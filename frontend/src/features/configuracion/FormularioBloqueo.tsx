import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { MensajeDeErrorBanner } from '../../components/badge/BannerDeAviso'
import { Campo } from '../../components/formulario/Campo'
import { CLASES_BOTON_PRIMARIO, CLASES_CONTROL, CLASES_TARJETA_MARCA, ariaDeError } from '../../components/formulario/estilos'
import { leerErrorDeApi } from '../../lib/erroresApi'
import type { Profesional, Sillon } from '../recursos/api'
import {
  AMBITOS_BLOQUEO,
  MOTIVOS_BLOQUEO,
  NOMBRES_DE_AMBITO,
  NOMBRES_DE_MOTIVO,
  useCrearBloqueo,
  type ResultadoBloqueo,
} from './api'
import { esquemaBloqueo, instanteDelConsultorio, type EntradaBloqueo } from './esquemas'

interface FormularioBloqueoProps {
  profesionales: Profesional[]
  sillones: Sillon[]
  alRegistrar: (resultado: ResultadoBloqueo) => void
}

/**
 * Alta de un bloqueo (spec "Registro de bloqueos con aviso de turnos afectados"): vacaciones, feriado, ausencia u
 * otro, para un profesional, un sillón o todo el consultorio. La franja se carga en hora del consultorio.
 */
export function FormularioBloqueo({ profesionales, sillones, alRegistrar }: FormularioBloqueoProps) {
  const crear = useCrearBloqueo()
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EntradaBloqueo>({
    resolver: zodResolver(esquemaBloqueo),
    defaultValues: { ambito: 'PROFESIONAL', profesionalId: '', sillonId: '', desde: '', hasta: '', motivo: 'VACACIONES', detalle: '' },
  })
  const ambito = useWatch({ control, name: 'ambito' })

  const enviar = handleSubmit(async (datos) => {
    setErrorGeneral(null)
    try {
      const resultado = await crear.mutateAsync({
        ambito: datos.ambito,
        profesionalId: datos.ambito === 'PROFESIONAL' ? Number(datos.profesionalId) : null,
        sillonId: datos.ambito === 'SILLON' ? Number(datos.sillonId) : null,
        inicio: instanteDelConsultorio(datos.desde),
        fin: instanteDelConsultorio(datos.hasta),
        motivo: datos.motivo,
        detalle: datos.detalle.trim() === '' ? null : datos.detalle.trim(),
      })
      reset()
      alRegistrar(resultado)
    } catch (causa) {
      setErrorGeneral(leerErrorDeApi(causa).general)
    }
  })

  return (
    <form
      aria-label="Nuevo bloqueo"
      onSubmit={enviar}
      noValidate
      className={`${CLASES_TARJETA_MARCA} flex flex-col gap-4 p-5`}
    >
      <div>
        <h2 className="text-lg font-bold text-texto">Registrar un bloqueo</h2>
        <p className="text-sm text-texto-suave">
          Vacaciones, feriados o ausencias. Los turnos que ya existen no se cancelan: si hay alguno en la franja, te lo
          avisamos para que lo reprogrames.
        </p>
      </div>
      {errorGeneral !== null && <MensajeDeErrorBanner>{errorGeneral}</MensajeDeErrorBanner>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="bloqueo-ambito" etiqueta="A quién afecta" error={errors.ambito?.message}>
          <select id="bloqueo-ambito" className={CLASES_CONTROL} {...register('ambito')}>
            {AMBITOS_BLOQUEO.map((opcion) => (
              <option key={opcion} value={opcion}>
                {NOMBRES_DE_AMBITO[opcion]}
              </option>
            ))}
          </select>
        </Campo>
        {ambito === 'PROFESIONAL' && (
          <Campo id="bloqueo-profesional" etiqueta="Profesional del bloqueo" error={errors.profesionalId?.message}>
            <select
              id="bloqueo-profesional"
              className={CLASES_CONTROL}
              {...ariaDeError('bloqueo-profesional', errors.profesionalId?.message)}
              {...register('profesionalId')}
            >
              <option value="">Elegí un profesional</option>
              {profesionales.map((profesional) => (
                <option key={profesional.id} value={String(profesional.id)}>
                  {profesional.nombre} {profesional.apellido}
                </option>
              ))}
            </select>
          </Campo>
        )}
        {ambito === 'SILLON' && (
          <Campo id="bloqueo-sillon" etiqueta="Sillón del bloqueo" error={errors.sillonId?.message}>
            <select
              id="bloqueo-sillon"
              className={CLASES_CONTROL}
              {...ariaDeError('bloqueo-sillon', errors.sillonId?.message)}
              {...register('sillonId')}
            >
              <option value="">Elegí un sillón</option>
              {sillones.map((sillon) => (
                <option key={sillon.id} value={String(sillon.id)}>
                  {sillon.nombre}
                </option>
              ))}
            </select>
          </Campo>
        )}
        <Campo id="bloqueo-desde" etiqueta="Desde" error={errors.desde?.message}>
          <input
            id="bloqueo-desde"
            type="datetime-local"
            className={CLASES_CONTROL}
            {...ariaDeError('bloqueo-desde', errors.desde?.message)}
            {...register('desde')}
          />
        </Campo>
        <Campo id="bloqueo-hasta" etiqueta="Hasta" error={errors.hasta?.message}>
          <input
            id="bloqueo-hasta"
            type="datetime-local"
            className={CLASES_CONTROL}
            {...ariaDeError('bloqueo-hasta', errors.hasta?.message)}
            {...register('hasta')}
          />
        </Campo>
        <Campo id="bloqueo-motivo" etiqueta="Motivo" error={errors.motivo?.message}>
          <select id="bloqueo-motivo" className={CLASES_CONTROL} {...register('motivo')}>
            {MOTIVOS_BLOQUEO.map((motivo) => (
              <option key={motivo} value={motivo}>
                {NOMBRES_DE_MOTIVO[motivo]}
              </option>
            ))}
          </select>
        </Campo>
        <Campo id="bloqueo-detalle" etiqueta="Detalle (opcional)" error={errors.detalle?.message}>
          <input
            id="bloqueo-detalle"
            type="text"
            maxLength={200}
            autoComplete="off"
            className={CLASES_CONTROL}
            {...ariaDeError('bloqueo-detalle', errors.detalle?.message)}
            {...register('detalle')}
          />
        </Campo>
      </div>
      <p className="text-sm text-texto-suave">Fechas y horas del consultorio (Argentina).</p>
      <div className="flex justify-end">
        <button type="submit" disabled={isSubmitting} className={CLASES_BOTON_PRIMARIO}>
          Registrar bloqueo
        </button>
      </div>
    </form>
  )
}
