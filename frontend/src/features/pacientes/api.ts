import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../../lib/apiClient'
import type { EstadoTurno } from '../agenda/api'

/**
 * API de la sección Pacientes (C-27; spec panel-pacientes). La búsqueda es un POST con el texto en el cuerpo: puede
 * ser un DNI o un email y no debe quedar en la URL, el historial ni los logs (Ley 25.326, design D1).
 */

export const TAMANO_DE_PAGINA = 10

export interface PacienteDelPanel {
  id: number
  dni: string
  nombre: string
  apellido: string
  telefono: string
  email: string
  turnos: number
  ausencias: number
}

/** C-29 (design D7): totales de la sección con el alcance del rol; no dependen del texto ni del filtro. */
export interface IndicadoresDePacientes {
  total: number
  conTurnos: number
  conAusencias: number
}

/** C-29: filtro rápido de la sección. */
export type FiltroDePacientes = 'todos' | 'con_turnos' | 'con_ausencias'

export interface PaginaDePacientes {
  pacientes: PacienteDelPanel[]
  total: number
  pagina: number
  tamano: number
  indicadores?: IndicadoresDePacientes
}

/** C-29 (design D8): alta de paciente desde la sección; el email es opcional como en la recepción. */
export interface DatosAltaDePaciente {
  dni: string
  nombre: string
  apellido: string
  telefono: string
  email: string
}

export interface ResumenDeAsistencia {
  asistidos: number
  pendientes: number
  cancelados: number
  ausencias: number
  total: number
}

export interface FichaDePaciente {
  id: number
  dni: string
  nombre: string
  apellido: string
  telefono: string
  email: string
  resumen: ResumenDeAsistencia
}

export interface TurnoDelPaciente {
  id: number
  inicio: string
  fin: string
  estado: EstadoTurno
  esSobreturno: boolean
  prestacion: { id: number; nombre: string }
  profesional: { id: number; nombre: string; apellido: string }
  sillon: { id: number; nombre: string }
}

export interface ContactoDePaciente {
  nombre: string
  apellido: string
  telefono: string
  email: string
}

export interface PacienteActualizado extends ContactoDePaciente {
  id: number
  dni: string
}

export const CLAVE_PACIENTES = ['pacientes'] as const

export function usePacientes(texto: string, pagina: number, filtro: FiltroDePacientes = 'todos') {
  return useQuery({
    queryKey: [...CLAVE_PACIENTES, 'consulta', texto, pagina, filtro],
    queryFn: () =>
      apiClient.post<PaginaDePacientes>('/api/pacientes/consulta', {
        texto,
        pagina,
        tamano: TAMANO_DE_PAGINA,
        filtro,
      }),
    placeholderData: keepPreviousData,
  })
}

/** C-29: alta de paciente (administrador y recepción). Refresca la búsqueda y los indicadores. */
export function useAltaDePaciente() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (datos: DatosAltaDePaciente) => apiClient.post<PacienteDelPanel>('/api/pacientes', datos),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: CLAVE_PACIENTES })
    },
  })
}

/** Ficha del paciente; también la usan la carga de turno y la lista de espera para precargar `?paciente=<id>`. */
export function obtenerFichaDePaciente(id: number): Promise<FichaDePaciente> {
  return apiClient.get<FichaDePaciente>(`/api/pacientes/${id}`)
}

export function useFichaDePaciente(id: number | null) {
  return useQuery({
    queryKey: [...CLAVE_PACIENTES, 'ficha', id],
    queryFn: () => obtenerFichaDePaciente(id ?? 0),
    enabled: id !== null,
    retry: false,
  })
}

export function useHistorialDePaciente(id: number | null) {
  return useQuery({
    queryKey: [...CLAVE_PACIENTES, 'turnos', id],
    queryFn: () => apiClient.get<TurnoDelPaciente[]>(`/api/pacientes/${id}/turnos`),
    enabled: id !== null,
  })
}

export function useEditarContacto(id: number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (contacto: ContactoDePaciente) => apiClient.put<PacienteActualizado>(`/api/pacientes/${id}`, contacto),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: CLAVE_PACIENTES })
    },
  })
}

/** Precarga por id (design D2): lee el parámetro `?paciente=` como un entero positivo o devuelve null. */
export function idDePacienteDe(parametro: string | null): number | null {
  if (parametro === null || !/^\d{1,18}$/.test(parametro)) {
    return null
  }
  const id = Number(parametro)
  return id > 0 ? id : null
}
