import { useRef, useState, type KeyboardEvent } from 'react'
import { Dialogo } from '../../components/formulario/Dialogo'
import { CLASES_ACCION, CLASES_BOTON_SECUNDARIO } from '../../components/formulario/estilos'
import { leerErrorDeApi } from '../../lib/erroresApi'
import { EtiquetaDeEstado, EtiquetaDeSobreturno } from '../agenda/EtiquetaDeEstado'
import { fechaCorta, fechaDeInstante, horaEnConsultorio } from '../agenda/fechas'
import { HistoriaClinicaPestana } from '../historia-clinica/HistoriaClinicaPestana'
import { useFichaDePaciente, useHistorialDePaciente, type PacienteDelPanel } from './api'
import { FormularioDeContacto } from './FormularioDeContacto'

/** Pestañas del panel del paciente (C-28): la clínica solo existe para profesional y administrador. */
export type VistaDelPaciente = 'ficha' | 'historia-clinica'

interface FichaDePacienteDialogoProps {
  paciente: Pick<PacienteDelPanel, 'id' | 'nombre' | 'apellido'>
  puedeEditar: boolean
  alCerrar: () => void
  /** C-28: muestra la pestaña "Historia clínica" (profesional y administrador; nunca recepción). */
  conHistoriaClinica?: boolean
  vistaInicial?: VistaDelPaciente
}

const PESTANAS: { vista: VistaDelPaciente; nombre: string }[] = [
  { vista: 'ficha', nombre: 'Ficha e historial' },
  { vista: 'historia-clinica', nombre: 'Historia clínica' },
]

const INDICADORES = [
  { clave: 'asistidos', nombre: 'Asistidos', tono: 'text-emerald-800 dark:text-emerald-200' },
  { clave: 'pendientes', nombre: 'Pendientes', tono: 'text-acento-fuerte dark:text-turquesa' },
  { clave: 'cancelados', nombre: 'Cancelados', tono: 'text-texto-suave' },
  { clave: 'ausencias', nombre: 'Ausencias', tono: 'text-rose-800 dark:text-rose-200' },
] as const

/**
 * Panel lateral del paciente (C-27; spec panel-pacientes). La pestaña "Ficha e historial" muestra contacto, resumen de
 * asistencia y cronología de turnos; administrador y recepción pueden editar el contacto. C-28 suma la pestaña
 * "Historia clínica" para profesional y administrador (spec historia-clinica), con el patrón de pestañas de WAI-ARIA.
 */
export function FichaDePacienteDialogo({
  paciente,
  puedeEditar,
  alCerrar,
  conHistoriaClinica = false,
  vistaInicial = 'ficha',
}: FichaDePacienteDialogoProps) {
  const [vista, setVista] = useState<VistaDelPaciente>(conHistoriaClinica ? vistaInicial : 'ficha')
  const pestanas = useRef<Record<VistaDelPaciente, HTMLButtonElement | null>>({ ficha: null, 'historia-clinica': null })
  const titulo = `${paciente.nombre} ${paciente.apellido}`

  function moverConTeclado(evento: KeyboardEvent<HTMLDivElement>) {
    if (evento.key !== 'ArrowRight' && evento.key !== 'ArrowLeft' && evento.key !== 'Home' && evento.key !== 'End') {
      return
    }
    evento.preventDefault()
    const indice = PESTANAS.findIndex((pestana) => pestana.vista === vista)
    const siguiente =
      evento.key === 'Home'
        ? 0
        : evento.key === 'End'
          ? PESTANAS.length - 1
          : (indice + (evento.key === 'ArrowRight' ? 1 : PESTANAS.length - 1)) % PESTANAS.length
    const destino = PESTANAS[siguiente].vista
    setVista(destino)
    pestanas.current[destino]?.focus()
  }

  return (
    <Dialogo titulo={titulo} alCerrar={alCerrar} lateral>
      {conHistoriaClinica && (
        <div
          role="tablist"
          aria-label={`Secciones de ${titulo}`}
          onKeyDown={moverConTeclado}
          className="flex gap-1 border-b border-borde"
        >
          {PESTANAS.map((pestana) => {
            const actual = pestana.vista === vista
            return (
              <button
                key={pestana.vista}
                ref={(elemento) => {
                  pestanas.current[pestana.vista] = elemento
                }}
                type="button"
                role="tab"
                id={`pestana-${pestana.vista}`}
                aria-selected={actual}
                aria-controls={`panel-${pestana.vista}`}
                tabIndex={actual ? 0 : -1}
                onClick={() => setVista(pestana.vista)}
                className={`-mb-px rounded-t-lg border-b-2 px-3 py-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-foco ${
                  actual ? 'border-acento text-texto' : 'border-transparent text-texto-suave hover:text-texto'
                }`}
              >
                {pestana.nombre}
              </button>
            )
          })}
        </div>
      )}
      {conHistoriaClinica ? (
        <div role="tabpanel" id={`panel-${vista}`} aria-labelledby={`pestana-${vista}`} className="flex flex-col gap-5">
          {vista === 'ficha' ? (
            <FichaEHistorial pacienteId={paciente.id} puedeEditar={puedeEditar} />
          ) : (
            <HistoriaClinicaPestana pacienteId={paciente.id} />
          )}
        </div>
      ) : (
        <FichaEHistorial pacienteId={paciente.id} puedeEditar={puedeEditar} />
      )}

      <div className="flex justify-end">
        <button type="button" onClick={alCerrar} className={CLASES_BOTON_SECUNDARIO}>
          Cerrar
        </button>
      </div>
    </Dialogo>
  )
}

/** Contacto, resumen de asistencia y cronología de turnos (C-27). No es la historia clínica. */
function FichaEHistorial({ pacienteId, puedeEditar }: { pacienteId: number; puedeEditar: boolean }) {
  const ficha = useFichaDePaciente(pacienteId)
  const historial = useHistorialDePaciente(pacienteId)
  const [editando, setEditando] = useState(false)
  const [aviso, setAviso] = useState('')

  const datos = ficha.data

  return (
    <>
      {ficha.isPending && <p className="text-sm text-texto-suave">Cargando la ficha…</p>}
      {ficha.isError && (
        <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-800">
          {leerErrorDeApi(ficha.error).general}
        </p>
      )}

      {datos !== undefined && (
        <>
          <section aria-labelledby="ficha-contacto" className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h3 id="ficha-contacto" className="text-sm font-semibold tracking-wide text-texto-suave uppercase">
                Contacto
              </h3>
              {puedeEditar && !editando && (
                <button
                  type="button"
                  onClick={() => {
                    setAviso('')
                    setEditando(true)
                  }}
                  className={CLASES_ACCION}
                >
                  Editar contacto
                </button>
              )}
            </div>
            {editando ? (
              <FormularioDeContacto
                ficha={datos}
                alCancelar={() => setEditando(false)}
                alGuardar={() => {
                  setEditando(false)
                  setAviso('Contacto actualizado')
                }}
              />
            ) : (
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                <dt className="text-texto-suave">DNI</dt>
                <dd className="font-medium text-texto">{datos.dni}</dd>
                <dt className="text-texto-suave">Teléfono</dt>
                <dd className="font-medium text-texto">{datos.telefono}</dd>
                <dt className="text-texto-suave">Email</dt>
                <dd className="font-medium break-all text-texto">{datos.email}</dd>
              </dl>
            )}
            <p role="status" className="text-sm font-medium text-emerald-800 dark:text-emerald-200">
              {aviso}
            </p>
          </section>

          <section aria-labelledby="ficha-resumen" className="flex flex-col gap-2">
            <h3 id="ficha-resumen" className="text-sm font-semibold tracking-wide text-texto-suave uppercase">
              Asistencia ({datos.resumen.total} {datos.resumen.total === 1 ? 'turno' : 'turnos'})
            </h3>
            <ul aria-label="Resumen de asistencia" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {INDICADORES.map((indicador) => (
                <li key={indicador.clave} className="rounded-xl border border-borde bg-tarjeta-suave p-3 text-center">
                  <span className={`block text-2xl font-bold ${indicador.tono}`}>{datos.resumen[indicador.clave]}</span>
                  <span className="block text-xs font-medium text-texto-suave">{indicador.nombre}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <section aria-labelledby="ficha-historial" className="flex flex-col gap-2">
        <h3 id="ficha-historial" className="text-sm font-semibold tracking-wide text-texto-suave uppercase">
          Historial de turnos
        </h3>
        {historial.isPending && <p className="text-sm text-texto-suave">Cargando turnos…</p>}
        {historial.data !== undefined && historial.data.length === 0 && (
          <p className="text-sm text-texto-suave">Todavía no tiene turnos.</p>
        )}
        {historial.data !== undefined && historial.data.length > 0 && (
          <ol aria-label="Cronología de turnos" className="relative flex flex-col gap-3 border-l-2 border-borde pl-4">
            {historial.data.map((turno) => (
              <li key={turno.id} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 -left-[1.4rem] h-3 w-3 rounded-full border-2 border-tarjeta bg-turquesa"
                />
                <p className="text-sm font-semibold text-texto">
                  {fechaCorta(fechaDeInstante(turno.inicio))} · {horaEnConsultorio(turno.inicio)}
                </p>
                <p className="text-sm text-texto">{turno.prestacion.nombre}</p>
                <p className="text-xs text-texto-suave">
                  {turno.profesional.nombre} {turno.profesional.apellido} · {turno.sillon.nombre}
                </p>
                <span className="mt-1 flex flex-wrap gap-1.5">
                  <EtiquetaDeEstado estado={turno.estado} />
                  {turno.esSobreturno && <EtiquetaDeSobreturno />}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  )
}
