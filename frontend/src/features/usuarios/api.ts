import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../../lib/apiClient'
import type { Rol, UsuarioSesion } from '../auth/sesion'

/** Usuario tal como lo devuelve la gestión de usuarios (mismos datos que la sesión). */
export type UsuarioGestionado = UsuarioSesion

export interface RolDisponible {
  codigo: Rol
  nombre: string
}

export interface ProfesionalDisponible {
  id: number
  nombre: string
  apellido: string
}

export interface DatosAlta {
  email: string
  contrasena: string
  rol: Rol
  profesionalId: number | null
}

export interface DatosCambioRol {
  rol: Rol
  profesionalId: number | null
}

const CLAVES = {
  usuarios: ['usuarios'] as const,
  roles: ['usuarios', 'roles'] as const,
  profesionalesDisponibles: ['usuarios', 'profesionales-disponibles'] as const,
  solicitudes: ['usuarios', 'solicitudes'] as const,
}

/** C-29: solicitud de acceso pendiente, sin datos de la credencial. */
export interface SolicitudDeAcceso {
  id: number
  nombre: string
  email: string
  rolSolicitado: 'recepcion' | 'profesional'
  creadaEn: string
}

export function useUsuarios() {
  return useQuery({ queryKey: CLAVES.usuarios, queryFn: () => apiClient.get<UsuarioGestionado[]>('/api/usuarios') })
}

export function useRoles() {
  return useQuery({
    queryKey: CLAVES.roles,
    queryFn: () => apiClient.get<RolDisponible[]>('/api/roles'),
    staleTime: Infinity,
  })
}

export function useProfesionalesDisponibles() {
  return useQuery({
    queryKey: CLAVES.profesionalesDisponibles,
    queryFn: () => apiClient.get<ProfesionalDisponible[]>('/api/usuarios/profesionales-disponibles'),
  })
}

/** Toda mutación invalida el listado y los profesionales disponibles (design D13). */
function useMutacionDeUsuarios<T, R>(accion: (datos: T) => Promise<R>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: accion,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CLAVES.usuarios, exact: true }),
        queryClient.invalidateQueries({ queryKey: CLAVES.profesionalesDisponibles }),
      ])
    },
  })
}

export function useCrearUsuario() {
  return useMutacionDeUsuarios((datos: DatosAlta) => apiClient.post<UsuarioGestionado>('/api/usuarios', datos))
}

export function useCambiarRol() {
  return useMutacionDeUsuarios(({ id, ...datos }: DatosCambioRol & { id: number }) =>
    apiClient.put<UsuarioGestionado>(`/api/usuarios/${id}/rol`, datos),
  )
}

export function useDesactivar() {
  return useMutacionDeUsuarios((id: number) => apiClient.post<UsuarioGestionado>(`/api/usuarios/${id}/desactivar`, {}))
}

export function useActivar() {
  return useMutacionDeUsuarios((id: number) => apiClient.post<UsuarioGestionado>(`/api/usuarios/${id}/activar`, {}))
}

export function useBlanquearContrasena() {
  return useMutacionDeUsuarios(({ id, contrasena }: { id: number; contrasena: string }) =>
    apiClient.put<void>(`/api/usuarios/${id}/contrasena`, { contrasena }),
  )
}

/** C-32: cambia el email de otro usuario; queda pendiente de verificación. */
export function useCambiarEmail() {
  return useMutacionDeUsuarios(({ id, email }: { id: number; email: string }) =>
    apiClient.put<UsuarioGestionado>(`/api/usuarios/${id}/email`, { email }),
  )
}

/** C-32: reenvía el correo de verificación de un usuario pendiente (202 sin cuerpo). */
export function useReenviarVerificacion() {
  return useMutacionDeUsuarios((id: number) => apiClient.post<void>(`/api/usuarios/${id}/reenviar-verificacion`, {}))
}

/** C-29: solicitudes de acceso pendientes, de la más antigua a la más nueva. */
export function useSolicitudesDeAcceso() {
  return useQuery({
    queryKey: CLAVES.solicitudes,
    queryFn: () => apiClient.get<SolicitudDeAcceso[]>('/api/usuarios/solicitudes'),
    retry: false,
  })
}

/** Resolver una solicitud cambia las pendientes y, al aprobar, los usuarios y los profesionales disponibles. */
function useMutacionDeSolicitudes<T>(accion: (datos: T) => Promise<unknown>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: accion,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CLAVES.solicitudes }),
        queryClient.invalidateQueries({ queryKey: CLAVES.usuarios, exact: true }),
        queryClient.invalidateQueries({ queryKey: CLAVES.profesionalesDisponibles }),
      ])
    },
  })
}

export function useAprobarSolicitud() {
  return useMutacionDeSolicitudes(({ id, ...datos }: DatosCambioRol & { id: number }) =>
    apiClient.post<UsuarioGestionado>(`/api/usuarios/solicitudes/${id}/aprobar`, datos),
  )
}

export function useRechazarSolicitud() {
  return useMutacionDeSolicitudes((id: number) => apiClient.post<void>(`/api/usuarios/solicitudes/${id}/rechazar`, {}))
}
