import { useState } from 'react'
import { Dialogo } from '../../components/formulario/Dialogo'
import { CLASES_ACCION, CLASES_BOTON_SECUNDARIO } from '../../components/formulario/estilos'
import { leerErrorDeApi } from '../../lib/erroresApi'
import { EtiquetaDeEstado, EtiquetaDeSobreturno } from '../agenda/EtiquetaDeEstado'
import { fechaCorta, fechaDeInstante, horaEnConsultorio } from '../agenda/fechas'
import { useFichaDePaciente, useHistorialDePaciente, type PacienteDelPanel } from './api'
import { FormularioDeContacto } from './FormularioDeContacto'

interface FichaDePacienteDialogoProps {
  paciente: PacienteDelPanel
  puedeEditar: boolean
  alCerrar: () => void
}

const INDICADORES = [
  { clave: 'asistidos', nombre: 'Asistidos', tono: 'text-emerald-800 dark:text-emerald-200' },
  { clave: 'pendientes', nombre: 'Pendientes', tono: 'text-acento-fuerte dark:text-turquesa' },
  { clave: 'cancelados', nombre: 'Cancelados', tono: 'text-texto-suave' },
  { clave: 'ausencias', nombre: 'Ausencias', tono: 'text-rose-800 dark:text-rose-200' },
] as const

/**
 * Ficha del paciente en un panel lateral (C-27; spec panel-pacientes "Ficha con resumen de asistencia" e "Historial"):
 * contacto, resumen de asistencia y cronología de turnos (del más reciente al más antiguo), en la zona del consultorio.
 * No es una ficha clínica (RN-PR-02). Administrador y recepción pueden editar el contacto.
 */
export function FichaDePacienteDialogo({ paciente, puedeEditar, alCerrar }: FichaDePacienteDialogoProps) {
  const ficha = useFichaDePaciente(paciente.id)
  const historial = useHistorialDePaciente(paciente.id)
  const [editando, setEditando] = useState(false)
  const [aviso, setAviso] = useState('')

  const datos = ficha.data

  return (
    <Dialogo titulo={`${paciente.nombre} ${paciente.apellido}`} alCerrar={alCerrar} lateral>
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

      <div className="flex justify-end">
        <button type="button" onClick={alCerrar} className={CLASES_BOTON_SECUNDARIO}>
          Cerrar
        </button>
      </div>
    </Dialogo>
  )
}
