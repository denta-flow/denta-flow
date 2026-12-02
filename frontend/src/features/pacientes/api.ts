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

export interface PaginaDePacientes {
  pacientes: PacienteDelPanel[]
  total: number
  pagina: number
  tamano: number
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

export function usePacientes(texto: string, pagina: number) {
  return useQuery({
    queryKey: [...CLAVE_PACIENTES, 'consulta', texto, pagina],
    queryFn: () =>
      apiClient.post<PaginaDePacientes>('/api/pacientes/consulta', { texto, pagina, tamano: TAMANO_DE_PAGINA }),
    placeholderData: keepPreviousData,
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
