import { useState, type FormEvent } from 'react'
import { Campo } from '../../components/formulario/Campo'
import { Dialogo } from '../../components/formulario/Dialogo'
import {
  ariaDeError,
  CLASES_ACCION,
  CLASES_BOTON_PRIMARIO,
  CLASES_BOTON_SECUNDARIO,
  CLASES_CONTROL,
} from '../../components/formulario/estilos'
import { ErrorApi } from '../../lib/apiClient'
import { useBuscarPacientePorDni, type PacienteEncontrado } from './api'
import { esquemaDni } from './esquemaCargaDeTurno'
import { normalizarTexto } from './filtroRapido'

interface BuscadorDePacientesDialogoProps {
  alElegir: (paciente: PacienteEncontrado) => void
  /** Cierra el buscador y deja el formulario listo para un paciente nuevo, con el DNI buscado si lo hay. */
  alCargarNuevo: (dni: string) => void
  alCerrar: () => void
}

/**
 * Buscador de pacientes de la carga manual (C-25, D14), en un diálogo con efecto cristal. Usa la misma búsqueda por
 * DNI de C-12 (`POST /api/pacientes/busqueda`, el DNI viaja en el cuerpo): la API no lista pacientes a propósito
 * (Ley 25.326). Los encontrados en esta apertura quedan en una lista que se puede filtrar por nombre o DNI; solo viven
 * en memoria mientras el diálogo está abierto.
 */
export function BuscadorDePacientesDialogo({ alElegir, alCargarNuevo, alCerrar }: BuscadorDePacientesDialogoProps) {
  const buscar = useBuscarPacientePorDni()
  const [dni, setDni] = useState('')
  const [errorDni, setErrorDni] = useState<string | undefined>(undefined)
  const [aviso, setAviso] = useState('')
  const [sinResultado, setSinResultado] = useState<string | null>(null)
  const [encontrados, setEncontrados] = useState<PacienteEncontrado[]>([])
  const [filtro, setFiltro] = useState('')

  async function alBuscar(evento: FormEvent) {
    evento.preventDefault()
    setAviso('')
    setSinResultado(null)
    const validado = esquemaDni.safeParse(dni)
    if (!validado.success) {
      setErrorDni(validado.error.issues[0].message)
      return
    }
    setErrorDni(undefined)
    try {
      const paciente = await buscar.mutateAsync(validado.data)
      setEncontrados((anteriores) => [paciente, ...anteriores.filter((otro) => otro.id !== paciente.id)])
      setAviso(`Encontrado: ${paciente.nombre} ${paciente.apellido}`)
    } catch (causa) {
      if (causa instanceof ErrorApi && causa.status === 404) {
        setSinResultado(validado.data)
        setAviso('No hay un paciente registrado con ese DNI')
      } else {
        setAviso('No se pudo buscar el paciente. Probá de nuevo.')
      }
    }
  }

  const palabras = normalizarTexto(filtro)
  const visibles = encontrados.filter((paciente) =>
    normalizarTexto(`${paciente.nombre} ${paciente.apellido} ${paciente.dni}`).includes(palabras),
  )

  return (
    <Dialogo titulo="Buscar paciente existente" alCerrar={alCerrar} cristal>
      <form onSubmit={(evento) => void alBuscar(evento)} noValidate className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <Campo id="buscador-dni" etiqueta="DNI del paciente" error={errorDni}>
          <input
            id="buscador-dni"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={dni}
            onChange={(evento) => setDni(evento.target.value)}
            className={CLASES_CONTROL}
            {...ariaDeError('buscador-dni', errorDni)}
          />
        </Campo>
        <button type="submit" disabled={buscar.isPending} className={CLASES_BOTON_PRIMARIO}>
          Buscar
        </button>
      </form>

      <p role="status" aria-live="polite" className="min-h-5 text-sm font-medium text-texto">
        {aviso}
      </p>

      {sinResultado !== null && (
        <button type="button" onClick={() => alCargarNuevo(sinResultado)} className={CLASES_BOTON_SECUNDARIO}>
          Cargar como paciente nuevo
        </button>
      )}

      {encontrados.length > 0 && (
        <section aria-labelledby="titulo-encontrados" className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="titulo-encontrados" className="text-sm font-semibold text-texto">
              Pacientes encontrados
            </h3>
            {encontrados.length > 1 && (
              <input
                type="search"
                aria-label="Filtrar pacientes encontrados"
                placeholder="Filtrar por nombre o DNI"
                value={filtro}
                onChange={(evento) => setFiltro(evento.target.value)}
                className="w-48 rounded-lg border border-slate-400 bg-tarjeta px-2 py-1 text-sm text-texto focus:outline-none focus-visible:ring-2 focus-visible:ring-foco"
              />
            )}
          </div>
          <ul aria-label="Pacientes encontrados" className="flex max-h-64 flex-col gap-2 overflow-y-auto">
            {visibles.map((paciente) => (
              <li
                key={paciente.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-borde bg-tarjeta-suave/80 p-3"
              >
                <div className="min-w-0 text-sm">
                  <p className="font-semibold text-texto">
                    {paciente.nombre} {paciente.apellido}
                  </p>
                  <p className="text-texto-suave">DNI {paciente.dni}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Usar a ${paciente.nombre} ${paciente.apellido}`}
                  onClick={() => alElegir(paciente)}
                  className={CLASES_ACCION}
                >
                  Usar
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap justify-end gap-2 border-t border-borde pt-3">
        <button type="button" onClick={() => alCargarNuevo('')} className={CLASES_BOTON_SECUNDARIO}>
          Cargar paciente nuevo
        </button>
        <button type="button" onClick={alCerrar} className={CLASES_BOTON_SECUNDARIO}>
          Cerrar
        </button>
      </div>
    </Dialogo>
  )
}
