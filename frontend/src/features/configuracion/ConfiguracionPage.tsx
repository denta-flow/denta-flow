import { useId, useState, type FormEvent } from 'react'
import { AvisoDeExito, MensajeDeErrorBanner } from '../../components/badge/BannerDeAviso'
import { EstadoBadge } from '../../components/badge/EstadoBadge'
import {
  CLASES_BOTON_PRIMARIO,
  CLASES_CONTROL,
  CLASES_ENCABEZADO_FIJO,
  CLASES_TARJETA_MARCA,
  ariaDeError,
} from '../../components/formulario/estilos'
import { leerErrorDeApi } from '../../lib/erroresApi'
import { PanelLayout } from '../auth/PanelLayout'
import { useActualizarParametro, useParametros, useReglasReserva, type Parametro } from './api'
import { errorDeParametro } from './esquemas'

/** Nombre corto y explicación en lenguaje simple de cada clave conocida del catálogo (C-07). */
const AYUDA: Record<string, { titulo: string; explicacion: string; femenino?: boolean }> = {
  'anticipacion-minima-horas': {
    titulo: 'Anticipación mínima',
    femenino: true,
    explicacion:
      'El paciente no puede reservar, reprogramar ni cancelar online turnos con menos de esta cantidad de horas de anticipación. Con 0, puede hacerlo hasta el momento del turno.',
  },
  'aviso-privacidad-texto': {
    titulo: 'Aviso de privacidad',
    explicacion: 'Texto que el paciente lee antes de dejar sus datos al reservar (Ley 25.326).',
  },
  'aviso-privacidad-leyenda': {
    titulo: 'Leyenda de aceptación',
    femenino: true,
    explicacion: 'Frase de la casilla que el paciente marca para aceptar el aviso de privacidad.',
  },
  'contacto-consultorio': {
    titulo: 'Contacto del consultorio',
    explicacion: 'Lo ve el paciente cuando no hay horarios online o el que eligió se ocupó: teléfono, horario o email.',
  },
  'whatsapp-plantilla': {
    titulo: 'Mensaje de WhatsApp',
    explicacion:
      'Mensaje que recepción abre desde la agenda. {nombre}, {fecha}, {hora}, {prestacion}, {profesional} y {enlace} se reemplazan por los datos del turno.',
  },
  'lista-espera-plazo-oferta-horas': {
    titulo: 'Plazo de la oferta de lista de espera',
    explicacion: 'Horas que tiene un paciente de la lista de espera para aceptar un horario que se liberó.',
  },
  'recordatorio-horas-antes': {
    titulo: 'Recordatorio por email',
    explicacion: 'Cuántas horas antes del turno sale el email que le pide al paciente confirmar.',
  },
  'reintento-confirmacion-horas': {
    titulo: 'Segundo aviso',
    explicacion:
      'Si el paciente no confirmó pasadas estas horas desde el recordatorio, se le reenvía el aviso y recepción ve la alerta en la agenda.',
  },
}

/**
 * Configuración clínica (C-26, spec configuracion-clinica-ui, design D5): los parámetros del consultorio con una
 * explicación de cada uno y el horizonte de la reserva en solo lectura. Solo para el administrador.
 */
export function ConfiguracionPage() {
  const parametros = useParametros()

  return (
    <PanelLayout>
      <main className="mx-auto flex max-w-5xl flex-col gap-6 p-4 sm:p-6">
        <div className={CLASES_ENCABEZADO_FIJO}>
          <h1 className="text-2xl font-bold tracking-tight text-texto sm:text-3xl">Configuración clínica</h1>
          <p className="text-texto-suave">Reglas del consultorio para la reserva online, los avisos y la lista de espera.</p>
        </div>
        {parametros.isError && <MensajeDeErrorBanner>No pudimos cargar los parámetros.</MensajeDeErrorBanner>}
        {parametros.isPending && <p className="text-texto-suave">Cargando los parámetros…</p>}
        <div className="grid gap-4 md:grid-cols-2">
          {parametros.data?.map((parametro) => <TarjetaDeParametro key={parametro.clave} parametro={parametro} />)}
          <Horizonte />
        </div>
      </main>
    </PanelLayout>
  )
}

function TarjetaDeParametro({ parametro }: { parametro: Parametro }) {
  const id = useId()
  const ayuda = AYUDA[parametro.clave] ?? { titulo: parametro.clave, explicacion: '' }
  const actualizar = useActualizarParametro()
  const [valor, setValor] = useState(parametro.valor)
  const [error, setError] = useState<string | undefined>(undefined)
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [aviso, setAviso] = useState('')
  const esEntero = parametro.tipo === 'entero'
  const idControl = `${id}-valor`

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    setAviso('')
    setErrorGeneral(null)
    const problema = errorDeParametro(parametro, valor)
    setError(problema ?? undefined)
    if (problema !== null) {
      return
    }
    try {
      await actualizar.mutateAsync({ clave: parametro.clave, valor: valor.trim() })
      setAviso(`${ayuda.titulo} ${ayuda.femenino === true ? 'guardada' : 'guardado'}`)
    } catch (causa) {
      setErrorGeneral(leerErrorDeApi(causa).general)
    }
  }

  return (
    <section aria-labelledby={`${id}-titulo`} className={`${CLASES_TARJETA_MARCA} flex flex-col gap-3 p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`${id}-titulo`} className="text-lg font-bold text-texto">
          {ayuda.titulo}
        </h2>
        {parametro.provisorio && (
          <EstadoBadge tono="ambar" punto>
            Provisorio
          </EstadoBadge>
        )}
      </div>
      <p className="text-sm text-texto-suave">{parametro.descripcion}</p>
      {ayuda.explicacion !== '' && <p className="text-sm text-texto">{ayuda.explicacion}</p>}
      <form onSubmit={guardar} noValidate className="flex flex-col gap-2">
        <label htmlFor={idControl} className="text-sm font-medium text-texto">
          {esEntero ? `Valor (${parametro.unidad ?? 'número'})` : 'Texto'}
        </label>
        {esEntero ? (
          <input
            id={idControl}
            type="number"
            inputMode="numeric"
            min={parametro.minimo ?? undefined}
            max={parametro.maximo ?? undefined}
            value={valor}
            onChange={(evento) => setValor(evento.target.value)}
            className={`${CLASES_CONTROL} max-w-40`}
            {...ariaDeError(idControl, error)}
          />
        ) : (
          <textarea
            id={idControl}
            rows={parametro.longitudMaxima !== null && (parametro.longitudMaxima ?? 0) > 300 ? 5 : 3}
            value={valor}
            onChange={(evento) => setValor(evento.target.value)}
            className={CLASES_CONTROL}
            {...ariaDeError(idControl, error)}
          />
        )}
        <p className="text-xs text-texto-suave">
          {esEntero
            ? `Entre ${parametro.minimo ?? 0} y ${parametro.maximo ?? '—'} ${parametro.unidad ?? ''}`.trim()
            : `${valor.trim().length} de ${parametro.longitudMaxima ?? '—'} caracteres`}
        </p>
        {error !== undefined && (
          <p id={`${idControl}-error`} className="text-sm text-red-800 dark:text-red-300">
            {error}
          </p>
        )}
        {errorGeneral !== null && <MensajeDeErrorBanner>{errorGeneral}</MensajeDeErrorBanner>}
        <AvisoDeExito mensaje={aviso} />
        <button type="submit" disabled={actualizar.isPending} className={`${CLASES_BOTON_PRIMARIO} self-start`}>
          Guardar
        </button>
      </form>
    </section>
  )
}

function Horizonte() {
  const reglas = useReglasReserva()
  return (
    <section aria-labelledby="titulo-horizonte" className={`${CLASES_TARJETA_MARCA} flex flex-col gap-3 p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="titulo-horizonte" className="text-lg font-bold text-texto">
          Horizonte de la reserva online
        </h2>
        <EstadoBadge tono="gris">Solo lectura</EstadoBadge>
      </div>
      <p className="text-3xl font-extrabold text-acento">
        {reglas.data === undefined ? '—' : `${reglas.data.diasMaximosConsulta} días`}
      </p>
      <p className="text-sm text-texto">
        Cantidad máxima de días que abarca una consulta de horarios disponibles. Se configura en el entorno del servidor
        (<code className="font-mono text-xs">app.disponibilidad.dias-maximos</code>), no desde el panel.
      </p>
    </section>
  )
}
