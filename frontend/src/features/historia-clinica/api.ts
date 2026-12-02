import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../../lib/apiClient'
import type { DatosDeAntecedentes, DatosDeEvolucion } from './esquemasHistoriaClinica'

/**
 * API de la historia clínica (C-28; spec historia-clinica). Es un dato sensible (Ley 25.326 y Ley 26.529): el backend
 * decide quién la lee y quién la escribe, y la pantalla solo refleja `puedeEscribir` y `puedeEditar`.
 */

export interface ProfesionalDeLaHistoria {
  id: number
  nombre: string
  apellido: string
}

export interface Antecedentes {
  alergias: string | null
  medicacionActual: string | null
  antecedentesMedicos: string | null
  observacionesGenerales: string | null
  actualizadoEn: string
  actualizadoPor: ProfesionalDeLaHistoria | null
}

export interface Evolucion {
  id: number
  /** Fecha local del consultorio (YYYY-MM-DD). */
  fechaAtencion: string
  piezaDental: string
  diagnostico: string
  tratamientoRealizado: string
  indicacionesPostoperatorias: string | null
  observaciones: string | null
  turnoId: number | null
  profesional: ProfesionalDeLaHistoria | null
  creadoEn: string
  actualizadoEn: string
  editada: boolean
  versiones: number
  puedeEditar: boolean
}

export interface TurnoAtendido {
  id: number
  inicio: string
  prestacion: string
}

export interface HistoriaClinica {
  antecedentes: Antecedentes | null
  puedeEscribir: boolean
  evoluciones: Evolucion[]
  turnosAtendidos: TurnoAtendido[]
}

export interface VersionDeEvolucion {
  fechaAtencion: string
  piezaDental: string
  diagnostico: string
  tratamientoRealizado: string
  indicacionesPostoperatorias: string | null
  observaciones: string | null
  turnoId: number | null
  escritoEn: string
  reemplazadoEn: string
}

const CLAVE = 'historia-clinica'

function ruta(pacienteId: number): string {
  return `/api/pacientes/${pacienteId}/historia-clinica`
}

export function useHistoriaClinica(pacienteId: number) {
  return useQuery({
    queryKey: [CLAVE, pacienteId],
    queryFn: () => apiClient.get<HistoriaClinica>(ruta(pacienteId)),
    retry: false,
    // Dato sensible: no queda en la caché después de cerrar la pestaña.
    gcTime: 0,
  })
}

export function useVersionesDeEvolucion(pacienteId: number, evolucionId: number, habilitada: boolean) {
  return useQuery({
    queryKey: [CLAVE, pacienteId, 'versiones', evolucionId],
    queryFn: () =>
      apiClient.get<VersionDeEvolucion[]>(`${ruta(pacienteId)}/evoluciones/${evolucionId}/versiones`),
    enabled: habilitada,
    gcTime: 0,
  })
}

export function useGuardarAntecedentes(pacienteId: number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (datos: DatosDeAntecedentes) => apiClient.put<Antecedentes>(`${ruta(pacienteId)}/antecedentes`, datos),
    onSuccess: () => qc.invalidateQueries({ queryKey: [CLAVE, pacienteId] }),
  })
}

/** Registra una evolución nueva o, con `evolucionId`, edita una propia (el backend guarda la versión anterior). */
export function useGuardarEvolucion(pacienteId: number, evolucionId: number | null) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (datos: DatosDeEvolucion) =>
      evolucionId === null
        ? apiClient.post<Evolucion>(`${ruta(pacienteId)}/evoluciones`, datos)
        : apiClient.put<Evolucion>(`${ruta(pacienteId)}/evoluciones/${evolucionId}`, datos),
    onSuccess: () => qc.invalidateQueries({ queryKey: [CLAVE, pacienteId] }),
  })
}
