import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { MensajeDeErrorBanner } from '../../components/badge/BannerDeAviso'
import { Campo } from '../../components/formulario/Campo'
import { Dialogo } from '../../components/formulario/Dialogo'
import {
  CLASES_BOTON_PRIMARIO,
  CLASES_BOTON_SECUNDARIO,
  CLASES_CONTROL,
  ariaDeError,
} from '../../components/formulario/estilos'
import { leerErrorDeApi } from '../../lib/erroresApi'
import { DIAS_SEMANA, NOMBRES_DE_DIA, useGuardarHorario, type DiaSemana, type Horario } from './api'
import { esquemaFranja, type EntradaFranja } from './esquemas'

interface FormularioFranjaProps {
  profesionalId: number
  /** Sin franja es un alta; con franja, su edición. */
  franja?: Horario
  diaInicial?: DiaSemana
  alTerminar: (mensaje: string) => void
  alCerrar: () => void
}

/** Alta y edición de una franja semanal (spec "Horario semanal por profesional"). El 409 deja el formulario cargado. */
export function FormularioFranja({ profesionalId, franja, diaInicial = 'LUNES', alTerminar, alCerrar }: FormularioFranjaProps) {
  const guardar = useGuardarHorario(profesionalId)
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EntradaFranja>({
    resolver: zodResolver(esquemaFranja),
    defaultValues: { dia: franja?.dia ?? diaInicial, inicio: franja?.inicio ?? '09:00', fin: franja?.fin ?? '13:00' },
  })

  const enviar = handleSubmit(async (datos) => {
    setErrorGeneral(null)
    try {
      await guardar.mutateAsync({ id: franja?.id, dia: datos.dia, inicio: datos.inicio, fin: datos.fin })
      alTerminar(franja === undefined ? 'Franja agregada' : 'Franja actualizada')
    } catch (causa) {
      setErrorGeneral(leerErrorDeApi(causa).general)
    }
  })

  return (
    <Dialogo titulo={franja === undefined ? 'Nueva franja de atención' : 'Editar franja de atención'} alCerrar={alCerrar}>
      <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
        {errorGeneral !== null && <MensajeDeErrorBanner>{errorGeneral}</MensajeDeErrorBanner>}
        <Campo id="franja-dia" etiqueta="Día" error={errors.dia?.message}>
          <select id="franja-dia" className={CLASES_CONTROL} {...register('dia')}>
            {DIAS_SEMANA.map((dia) => (
              <option key={dia} value={dia}>
                {NOMBRES_DE_DIA[dia]}
              </option>
            ))}
          </select>
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo id="franja-inicio" etiqueta="Desde" error={errors.inicio?.message}>
            <input
              id="franja-inicio"
              type="time"
              step={60}
              className={CLASES_CONTROL}
              {...ariaDeError('franja-inicio', errors.inicio?.message)}
              {...register('inicio')}
            />
          </Campo>
          <Campo id="franja-fin" etiqueta="Hasta" error={errors.fin?.message}>
            <input
              id="franja-fin"
              type="time"
              step={60}
              className={CLASES_CONTROL}
              {...ariaDeError('franja-fin', errors.fin?.message)}
              {...register('fin')}
            />
          </Campo>
        </div>
        <p className="text-sm text-texto-suave">Horas del consultorio (Argentina). Las franjas contiguas se permiten.</p>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={alCerrar} className={CLASES_BOTON_SECUNDARIO}>
            Cancelar
          </button>
          <button type="submit" disabled={isSubmitting} className={CLASES_BOTON_PRIMARIO}>
            Guardar franja
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
