import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../../lib/apiClient'

/**
 * Configuración clínica del panel (C-26, design D5): horarios semanales y bloqueos (API de C-06) y parámetros del
 * consultorio (API de C-07). Los contratos son los de esos changes; acá solo se tipan.
 */

export const DIAS_SEMANA = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO'] as const
export type DiaSemana = (typeof DIAS_SEMANA)[number]

export const NOMBRES_DE_DIA: Record<DiaSemana, string> = {
  LUNES: 'Lunes',
  MARTES: 'Martes',
  MIERCOLES: 'Miércoles',
  JUEVES: 'Jueves',
  VIERNES: 'Viernes',
  SABADO: 'Sábado',
  DOMINGO: 'Domingo',
}

export interface Horario {
  id: number
  profesionalId: number
  dia: DiaSemana
  /** `HH:mm` en hora del consultorio. */
  inicio: string
  fin: string
}

export interface DatosHorario {
  dia: DiaSemana
  inicio: string
  fin: string
}

export const AMBITOS_BLOQUEO = ['PROFESIONAL', 'SILLON', 'CONSULTORIO'] as const
export type AmbitoBloqueo = (typeof AMBITOS_BLOQUEO)[number]

export const NOMBRES_DE_AMBITO: Record<AmbitoBloqueo, string> = {
  PROFESIONAL: 'Un profesional',
  SILLON: 'Un sillón',
  CONSULTORIO: 'Todo el consultorio',
}

export const MOTIVOS_BLOQUEO = ['VACACIONES', 'FERIADO', 'AUSENCIA', 'OTRO'] as const
export type MotivoBloqueo = (typeof MOTIVOS_BLOQUEO)[number]

export const NOMBRES_DE_MOTIVO: Record<MotivoBloqueo, string> = {
  VACACIONES: 'Vacaciones',
  FERIADO: 'Feriado',
  AUSENCIA: 'Ausencia',
  OTRO: 'Otro',
}

export interface Bloqueo {
  id: number
  ambito: AmbitoBloqueo
  profesionalId: number | null
  sillonId: number | null
  /** ISO-8601 con el desplazamiento del consultorio (`-03:00`). */
  inicio: string
  fin: string
  motivo: MotivoBloqueo
  detalle: string | null
  modificadoPor: number
  modificadoEn: string
}

/** Turno activo dentro de la franja del bloqueo: sin datos del paciente (PA-11). */
export interface TurnoAfectado {
  turnoId: number
  inicio: string
  fin: string
  profesionalId: number
  sillonId: number
}

export interface ResultadoBloqueo {
  bloqueo: Bloqueo
  turnosAfectados: TurnoAfectado[]
}

export interface DatosBloqueo {
  ambito: AmbitoBloqueo
  profesionalId: number | null
  sillonId: number | null
  inicio: string
  fin: string
  motivo: MotivoBloqueo
  detalle: string | null
}

export interface Parametro {
  clave: string
  descripcion: string
  tipo: 'entero' | 'texto'
  unidad?: string | null
  minimo?: number | null
  maximo?: number | null
  longitudMaxima?: number | null
  /** Siempre como texto, también los enteros. */
  valor: string
  provisorio: boolean
  actualizadoEn: string | null
  actualizadoPor: number | null
}

/** Reglas públicas de la reserva (C-26, design D3). */
export interface ReglasReserva {
  anticipacionMinimaHoras: number
  diasMaximosConsulta: number
}

export const CLAVES_CONFIGURACION = {
  horarios: (profesionalId: number) => ['configuracion', 'horarios', profesionalId] as const,
  bloqueos: ['configuracion', 'bloqueos'] as const,
  parametros: ['configuracion', 'parametros'] as const,
  reglas: ['publico', 'reglas-reserva'] as const,
}

export function useHorarios(profesionalId: number | null) {
  return useQuery({
    queryKey: CLAVES_CONFIGURACION.horarios(profesionalId ?? 0),
    queryFn: () => apiClient.get<Horario[]>(`/api/profesionales/${profesionalId}/horarios`),
    enabled: profesionalId !== null,
  })
}

export function useGuardarHorario(profesionalId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...datos }: DatosHorario & { id?: number }) =>
      id === undefined
        ? apiClient.post<Horario>(`/api/profesionales/${profesionalId}/horarios`, datos)
        : apiClient.put<Horario>(`/api/horarios/${id}`, datos),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CLAVES_CONFIGURACION.horarios(profesionalId) }),
  })
}

/** Bloqueos que se superponen con [desde, hasta), con desplazamiento del consultorio. */
export function useBloqueos(desde: string, hasta: string) {
  return useQuery({
    queryKey: [...CLAVES_CONFIGURACION.bloqueos, desde, hasta],
    queryFn: () =>
      apiClient.get<Bloqueo[]>(`/api/bloqueos?${new URLSearchParams({ desde, hasta }).toString()}`),
  })
}

export function useCrearBloqueo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (datos: DatosBloqueo) => apiClient.post<ResultadoBloqueo>('/api/bloqueos', datos),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CLAVES_CONFIGURACION.bloqueos }),
  })
}

export function useParametros() {
  return useQuery({
    queryKey: CLAVES_CONFIGURACION.parametros,
    queryFn: () => apiClient.get<Parametro[]>('/api/parametros'),
  })
}

export function useActualizarParametro() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ clave, valor }: { clave: string; valor: string }) =>
      apiClient.put<Parametro>(`/api/parametros/${encodeURIComponent(clave)}`, { valor }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CLAVES_CONFIGURACION.parametros }),
  })
}

/** Endpoint público: no manda el token aunque haya sesión. */
export function useReglasReserva(habilitada = true) {
  return useQuery({
    queryKey: CLAVES_CONFIGURACION.reglas,
    queryFn: () => apiClient.get<ReglasReserva>('/api/publico/reglas-reserva', { autenticar: false }),
    enabled: habilitada,
  })
}
