import { useId } from 'react'
import { Link } from 'react-router-dom'
import { CLASES_ACCION_PILL } from '../../components/formulario/estilos'
import { fechaCorta, fechaDeInstante, horaEnConsultorio } from '../agenda/fechas'
import type { Profesional, Sillon } from '../recursos/api'
import type { TurnoAfectado } from './api'

interface AlertaTurnosAfectadosProps {
  turnos: TurnoAfectado[]
  profesionales: Profesional[]
  sillones: Sillon[]
}

/**
 * Aviso de los turnos activos que quedaron dentro de un bloqueo (spec "Registro de bloqueos con aviso de turnos
 * afectados", PA-11). Solo informa: el backend no los modifica. Sin datos del paciente, porque la API no los manda.
 */
export function AlertaTurnosAfectados({ turnos, profesionales, sillones }: AlertaTurnosAfectadosProps) {
  const idTitulo = useId()
  const fechas = [...new Set(turnos.map((turno) => fechaDeInstante(turno.inicio)))]
  const nombreDe = (id: number) => {
    const profesional = profesionales.find((p) => p.id === id)
    return profesional === undefined ? `Profesional ${id}` : `${profesional.nombre} ${profesional.apellido}`
  }
  const sillonDe = (id: number) => sillones.find((s) => s.id === id)?.nombre ?? `Sillón ${id}`

  return (
    <section
      aria-labelledby={idTitulo}
      className="flex flex-col gap-3 rounded-2xl border border-amber-500/50 bg-amber-50 p-5 text-amber-950 shadow-sm dark:border-amber-400/40 dark:bg-amber-400/10 dark:text-amber-100"
    >
      <h2 id={idTitulo} className="flex items-center gap-2 text-lg font-bold">
        <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 8v5m0 3.5v.01M10.3 3.9 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z" />
        </svg>
        {turnos.length === 1 ? '1 turno afectado por el bloqueo' : `${turnos.length} turnos afectados por el bloqueo`}
      </h2>
      <p className="text-sm">
        El bloqueo quedó registrado, pero estos turnos activos caen dentro de la franja y no se modificaron:
        reprogramalos o avisá a los pacientes desde la agenda.
      </p>
      <ul className="flex flex-col gap-2">
        {turnos.map((turno) => (
          <li
            key={turno.turnoId}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-amber-500/30 bg-white/70 px-3 py-2 text-sm dark:bg-white/5"
          >
            <span className="font-semibold">
              {fechaCorta(fechaDeInstante(turno.inicio))} · {horaEnConsultorio(turno.inicio)}–{horaEnConsultorio(turno.fin)}
            </span>
            <span>{nombreDe(turno.profesionalId)}</span>
            <span>{sillonDe(turno.sillonId)}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        {fechas.map((fecha) => {
          const [, mes, dia] = fecha.split('-')
          return (
            <Link key={fecha} to={`/panel/agenda?fecha=${fecha}`} className={CLASES_ACCION_PILL}>
              Ir a la agenda del {Number(dia)}/{mes}
            </Link>
          )
        })}
      </div>
    </section>
  )
}
