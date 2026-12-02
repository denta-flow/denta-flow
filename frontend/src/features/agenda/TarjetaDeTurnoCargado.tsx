import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { CLASES_BOTON_PRIMARIO, CLASES_BOTON_SECUNDARIO } from '../../components/formulario/estilos'
import { IconoDeAccion } from '../../components/marca/IconoDeAccion'
import type { EstadoTurno } from './api'
import { EtiquetaDeEstado, EtiquetaDeSobreturno } from './EtiquetaDeEstado'
import { fechaLarga } from './fechas'

/** Resumen del turno recién cargado: solo lo que ya estaba en pantalla (sin DNI, teléfono ni email, Ley 25.326). */
export interface ResumenDeTurnoCargado {
  esSobreturno: boolean
  paciente: string
  prestacion: string
  profesional: string
  sillon: string
  /** AAAA-MM-DD en el consultorio. */
  fecha: string
  horaInicio: string
  horaFin: string
  estado: EstadoTurno
}

interface TarjetaDeTurnoCargadoProps {
  resumen: ResumenDeTurnoCargado
  alCargarOtro: () => void
}

/**
 * Confirmación de la carga manual (C-25, inspirada en el comprobante de facturAR): ícono de éxito, resumen completo y
 * acciones "Ver en la agenda" (con la fecha exacta del turno) y "Cargar otro turno". El anuncio para lectores de
 * pantalla sigue siendo el `role="status"` de la pantalla ("Turno cargado"); acá el foco va al título para seguir.
 */
export function TarjetaDeTurnoCargado({ resumen, alCargarOtro }: TarjetaDeTurnoCargadoProps) {
  const titulo = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    titulo.current?.focus()
  }, [resumen])

  const filas: [string, string][] = [
    ['Paciente', resumen.paciente],
    ['Prestación', resumen.prestacion],
    ['Profesional', resumen.profesional],
    ['Sillón', resumen.sillon],
    ['Fecha', fechaLarga(resumen.fecha)],
    ['Horario', resumen.horaFin === '' ? resumen.horaInicio : `${resumen.horaInicio} a ${resumen.horaFin}`],
  ]

  return (
    <section
      aria-labelledby="titulo-turno-cargado"
      data-testid="tarjeta-turno-cargado"
      className="tarjeta-marca flex flex-col gap-4 rounded-2xl border border-emerald-600/40 bg-tarjeta p-5 shadow-[0_1px_2px_rgba(15,23,42,0.06),0_16px_36px_-18px_rgba(16,185,129,0.45)] sm:p-6 dark:border-emerald-400/30 dark:shadow-[0_0_32px_-12px_rgba(45,212,191,0.45)]"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-700 ring-4 ring-emerald-500/15 dark:bg-emerald-400/15 dark:text-emerald-300"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-7 w-7"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
        </span>
        <div className="flex min-w-0 flex-col gap-1.5">
          <h2
            ref={titulo}
            tabIndex={-1}
            id="titulo-turno-cargado"
            className="text-xl font-bold text-texto focus:outline-none"
          >
            {resumen.esSobreturno ? '¡Listo! El sobreturno quedó agendado' : '¡Listo! El turno quedó agendado'}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <EtiquetaDeEstado estado={resumen.estado} />
            {resumen.esSobreturno && <EtiquetaDeSobreturno />}
          </div>
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-x-4 gap-y-1 rounded-xl border border-borde bg-tarjeta-suave p-4 text-sm sm:grid-cols-[auto_1fr] sm:gap-y-2">
        {filas.map(([etiqueta, valor]) => (
          <div key={etiqueta} className="contents">
            <dt className="font-semibold text-texto-suave">{etiqueta}</dt>
            <dd className="font-medium break-words text-texto max-sm:mb-2">{valor}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Link to={`/panel/agenda?fecha=${resumen.fecha}`} className={`${CLASES_BOTON_PRIMARIO} min-h-11`}>
          <IconoDeAccion tipo="calendario" />
          Ver en la agenda
        </Link>
        <button type="button" onClick={alCargarOtro} className={`${CLASES_BOTON_SECUNDARIO} min-h-11`}>
          Cargar otro turno
        </button>
      </div>
    </section>
  )
}
