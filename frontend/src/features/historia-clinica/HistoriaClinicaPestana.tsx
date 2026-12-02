import { useState } from 'react'
import { EstadoBadge } from '../../components/badge/EstadoBadge'
import { CLASES_ACCION } from '../../components/formulario/estilos'
import { leerErrorDeApi } from '../../lib/erroresApi'
import { fechaCorta, fechaDeInstante, horaEnConsultorio } from '../agenda/fechas'
import { useHistoriaClinica, useVersionesDeEvolucion, type Antecedentes, type Evolucion, type HistoriaClinica } from './api'
import { FormularioDeAntecedentes } from './FormularioDeAntecedentes'
import { FormularioDeEvolucion } from './FormularioDeEvolucion'
import { etiquetaDePieza } from './piezasDentales'

interface HistoriaClinicaPestanaProps {
  pacienteId: number
}

/** Qué formulario está abierto: a lo sumo uno a la vez, para no repetir etiquetas. */
type Edicion = { tipo: 'antecedentes' } | { tipo: 'nueva' } | { tipo: 'evolucion'; evolucion: Evolucion } | null

const CLASES_TITULO = 'text-sm font-semibold tracking-wide text-texto-suave uppercase'

function nombreDe(profesional: Evolucion['profesional']): string {
  return profesional === null ? 'Profesional' : `${profesional.nombre} ${profesional.apellido}`
}

function fechaYHora(instante: string): string {
  return `${fechaCorta(fechaDeInstante(instante))} · ${horaEnConsultorio(instante)}`
}

/**
 * Pestaña "Historia clínica" del panel del paciente (C-28; spec historia-clinica). Muestra primero la alerta de alergias,
 * después los antecedentes y las evoluciones con pieza, profesional y fecha. El profesional que atendió al paciente
 * puede escribir; el administrador la ve en solo lectura (auditoría). El backend es quien autoriza (Ley 26.529).
 */
export function HistoriaClinicaPestana({ pacienteId }: HistoriaClinicaPestanaProps) {
  const historia = useHistoriaClinica(pacienteId)
  const [edicion, setEdicion] = useState<Edicion>(null)
  const [aviso, setAviso] = useState('')

  if (historia.isPending) {
    return <p className="text-sm text-texto-suave">Cargando la historia clínica…</p>
  }
  if (historia.isError) {
    return (
      <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">
        {leerErrorDeApi(historia.error).general}
      </p>
    )
  }

  const datos: HistoriaClinica = historia.data
  const terminar = (mensaje: string) => {
    setEdicion(null)
    setAviso(mensaje)
  }

  return (
    <div className="flex flex-col gap-5">
      {datos.antecedentes?.alergias != null && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border-2 border-rose-600 bg-rose-50 p-3 text-sm text-rose-900 dark:border-rose-400 dark:bg-rose-950/50 dark:text-rose-100"
        >
          <span aria-hidden="true" className="text-lg leading-none">⚠</span>
          <span>
            <strong className="font-bold">Alergias: </strong>
            {datos.antecedentes.alergias}
          </span>
        </p>
      )}
      {!datos.puedeEscribir && (
        <p className="rounded-lg border border-borde bg-tarjeta-suave p-3 text-sm text-texto-suave">
          Solo lectura (auditoría). La historia clínica la escribe el profesional que atendió al paciente.
        </p>
      )}
      <p role="status" className="text-sm font-medium text-emerald-800 empty:hidden dark:text-emerald-200">
        {aviso}
      </p>

      <section aria-labelledby="hc-antecedentes" className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 id="hc-antecedentes" className={CLASES_TITULO}>
            Antecedentes clínicos
          </h3>
          {datos.puedeEscribir && edicion === null && (
            <button
              type="button"
              onClick={() => {
                setAviso('')
                setEdicion({ tipo: 'antecedentes' })
              }}
              className={CLASES_ACCION}
            >
              Editar antecedentes
            </button>
          )}
        </div>
        {edicion?.tipo === 'antecedentes' ? (
          <FormularioDeAntecedentes
            pacienteId={pacienteId}
            antecedentes={datos.antecedentes}
            alCancelar={() => setEdicion(null)}
            alGuardar={() => terminar('Antecedentes guardados')}
          />
        ) : (
          <TarjetasDeAntecedentes antecedentes={datos.antecedentes} />
        )}
      </section>

      <section aria-labelledby="hc-evoluciones" className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 id="hc-evoluciones" className={CLASES_TITULO}>
            Evoluciones odontológicas
          </h3>
          {datos.puedeEscribir && edicion === null && (
            <button
              type="button"
              onClick={() => {
                setAviso('')
                setEdicion({ tipo: 'nueva' })
              }}
              className={CLASES_ACCION}
            >
              + Nueva evolución
            </button>
          )}
        </div>
        {edicion?.tipo === 'nueva' && (
          <FormularioDeEvolucion
            pacienteId={pacienteId}
            turnosAtendidos={datos.turnosAtendidos}
            alCancelar={() => setEdicion(null)}
            alGuardar={() => terminar('Evolución registrada')}
          />
        )}
        {datos.evoluciones.length === 0 ? (
          <p className="text-sm text-texto-suave">Todavía no hay evoluciones registradas.</p>
        ) : (
          <ol aria-label="Evoluciones odontológicas" className="flex flex-col gap-3">
            {datos.evoluciones.map((evolucion) =>
              edicion?.tipo === 'evolucion' && edicion.evolucion.id === evolucion.id ? (
                <li key={evolucion.id}>
                  <FormularioDeEvolucion
                    pacienteId={pacienteId}
                    evolucion={evolucion}
                    turnosAtendidos={datos.turnosAtendidos}
                    alCancelar={() => setEdicion(null)}
                    alGuardar={() => terminar('Evolución actualizada')}
                  />
                </li>
              ) : (
                <TarjetaDeEvolucion
                  key={evolucion.id}
                  pacienteId={pacienteId}
                  evolucion={evolucion}
                  puedeEditar={evolucion.puedeEditar && edicion === null}
                  alEditar={() => {
                    setAviso('')
                    setEdicion({ tipo: 'evolucion', evolucion })
                  }}
                />
              ),
            )}
          </ol>
        )}
      </section>
    </div>
  )
}

function TarjetasDeAntecedentes({ antecedentes }: { antecedentes: Antecedentes | null }) {
  if (antecedentes === null) {
    return <p className="text-sm text-texto-suave">Sin antecedentes registrados.</p>
  }
  const campos = [
    { nombre: 'Alergias', valor: antecedentes.alergias, alerta: true },
    { nombre: 'Medicación actual', valor: antecedentes.medicacionActual, alerta: false },
    { nombre: 'Antecedentes médicos', valor: antecedentes.antecedentesMedicos, alerta: false },
    { nombre: 'Observaciones generales', valor: antecedentes.observacionesGenerales, alerta: false },
  ]
  return (
    <>
      <dl className="grid gap-2 sm:grid-cols-2">
        {campos.map((campo) => (
          <div
            key={campo.nombre}
            className={`rounded-xl border p-3 ${
              campo.alerta && campo.valor !== null
                ? 'border-rose-300 bg-rose-50/60 dark:border-rose-400/40 dark:bg-rose-950/30'
                : 'border-borde bg-tarjeta-suave'
            }`}
          >
            <dt className="text-xs font-semibold tracking-wide text-texto-suave uppercase">{campo.nombre}</dt>
            <dd className={`mt-1 text-sm break-words whitespace-pre-line ${campo.valor === null ? 'text-texto-suave italic' : 'text-texto'}`}>
              {campo.valor ?? 'Sin datos'}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-texto-suave">
        Actualizado por {nombreDe(antecedentes.actualizadoPor)} el {fechaYHora(antecedentes.actualizadoEn)}
      </p>
    </>
  )
}

interface TarjetaDeEvolucionProps {
  pacienteId: number
  evolucion: Evolucion
  puedeEditar: boolean
  alEditar: () => void
}

function TarjetaDeEvolucion({ pacienteId, evolucion, puedeEditar, alEditar }: TarjetaDeEvolucionProps) {
  const [viendoVersiones, setViendoVersiones] = useState(false)
  const fecha = fechaCorta(evolucion.fechaAtencion)
  return (
    <li className="flex flex-col gap-2 rounded-xl border border-borde bg-tarjeta p-3 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-texto">{fecha}</span>
        <EstadoBadge tono="turquesa" className="font-semibold">
          {etiquetaDePieza(evolucion.piezaDental)}
        </EstadoBadge>
        {evolucion.editada && <EstadoBadge tono="ambar">Editada</EstadoBadge>}
      </div>
      <p className="text-xs text-texto-suave">{nombreDe(evolucion.profesional)}</p>
      <dl className="grid gap-1 text-sm">
        <dt className="font-medium text-texto">Diagnóstico</dt>
        <dd className="break-words whitespace-pre-line text-texto">{evolucion.diagnostico}</dd>
        <dt className="font-medium text-texto">Tratamiento realizado</dt>
        <dd className="break-words whitespace-pre-line text-texto">{evolucion.tratamientoRealizado}</dd>
        {evolucion.indicacionesPostoperatorias !== null && (
          <>
            <dt className="font-medium text-texto">Indicaciones postoperatorias</dt>
            <dd className="break-words whitespace-pre-line text-texto">{evolucion.indicacionesPostoperatorias}</dd>
          </>
        )}
        {evolucion.observaciones !== null && (
          <>
            <dt className="font-medium text-texto">Comentarios clínicos</dt>
            <dd className="break-words whitespace-pre-line text-texto">{evolucion.observaciones}</dd>
          </>
        )}
      </dl>
      {(puedeEditar || evolucion.editada) && (
        <div className="flex flex-wrap gap-2 border-t border-borde pt-2">
          {puedeEditar && (
            <button type="button" onClick={alEditar} aria-label={`Editar evolución del ${fecha}`} className={CLASES_ACCION}>
              Editar
            </button>
          )}
          {evolucion.editada && (
            <button
              type="button"
              aria-expanded={viendoVersiones}
              onClick={() => setViendoVersiones((abierto) => !abierto)}
              className={CLASES_ACCION}
            >
              {viendoVersiones ? 'Ocultar versiones anteriores' : `Ver versiones anteriores (${evolucion.versiones})`}
            </button>
          )}
        </div>
      )}
      {viendoVersiones && <VersionesAnteriores pacienteId={pacienteId} evolucionId={evolucion.id} />}
    </li>
  )
}

function VersionesAnteriores({ pacienteId, evolucionId }: { pacienteId: number; evolucionId: number }) {
  const versiones = useVersionesDeEvolucion(pacienteId, evolucionId, true)
  if (versiones.isPending) {
    return <p className="text-sm text-texto-suave">Cargando versiones…</p>
  }
  if (versiones.isError) {
    return <p className="text-sm text-red-800 dark:text-red-200">{leerErrorDeApi(versiones.error).general}</p>
  }
  return (
    <ol aria-label="Versiones anteriores" className="flex flex-col gap-2 border-l-2 border-borde pl-3">
      {versiones.data.map((version) => (
        <li key={version.reemplazadoEn} className="text-sm text-texto-suave">
          <p className="text-xs">
            Escrita el {fechaYHora(version.escritoEn)}; reemplazada el {fechaYHora(version.reemplazadoEn)}
          </p>
          <p className="text-texto">
            {etiquetaDePieza(version.piezaDental)} · {fechaCorta(version.fechaAtencion)}
          </p>
          <p className="break-words whitespace-pre-line">
            <span className="font-medium text-texto">Diagnóstico: </span>
            {version.diagnostico}
          </p>
          <p className="break-words whitespace-pre-line">
            <span className="font-medium text-texto">Tratamiento: </span>
            {version.tratamientoRealizado}
          </p>
        </li>
      ))}
    </ol>
  )
}
