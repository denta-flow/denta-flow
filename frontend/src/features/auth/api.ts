import { apiClient } from '../../lib/apiClient'
import type { Sesion, UsuarioSesion } from './sesion'

export interface DatosIngreso {
  email: string
  contrasena: string
}

/** Ingreso del personal. Va sin token: es la única forma de obtener uno. */
export function ingresar(datos: DatosIngreso): Promise<Sesion> {
  return apiClient.post<Sesion>('/api/auth/login', datos, { autenticar: false })
}

/** Usuario autenticado, con el rol y el estado vigentes. */
export function obtenerUsuarioActual(): Promise<UsuarioSesion> {
  return apiClient.get<UsuarioSesion>('/api/auth/yo')
}

export const CLAVE_USUARIO_ACTUAL = ['auth', 'yo'] as const

/** Respuesta genérica de los pedidos públicos de cuenta (C-29, design D2). */
export interface MensajeDeCuenta {
  mensaje: string
}

export type RolSolicitable = 'recepcion' | 'profesional'

export interface DatosSolicitudDeAcceso {
  nombre: string
  email: string
  contrasena: string
  rol: RolSolicitable
}

/** C-29: pide el enlace para restablecer la contraseña. Responde siempre lo mismo. */
export function recuperarContrasena(email: string): Promise<MensajeDeCuenta> {
  return apiClient.post<MensajeDeCuenta>('/api/auth/recuperar-contrasena', { email }, { autenticar: false })
}

/** C-29: restablece la contraseña con el token del enlace. */
export function restablecerContrasena(token: string, contrasena: string): Promise<MensajeDeCuenta> {
  return apiClient.post<MensajeDeCuenta>(
    '/api/auth/restablecer-contrasena',
    { token, contrasena },
    { autenticar: false },
  )
}

/** C-32: confirma el email del personal con el token del enlace de verificación. */
export function verificarEmail(token: string): Promise<MensajeDeCuenta> {
  return apiClient.post<MensajeDeCuenta>('/api/auth/verificar-email', { token }, { autenticar: false })
}

/** C-29: solicitud de acceso del personal; queda pendiente de aprobación del administrador. */
export function solicitarAcceso(datos: DatosSolicitudDeAcceso): Promise<MensajeDeCuenta> {
  return apiClient.post<MensajeDeCuenta>('/api/auth/solicitar-acceso', datos, { autenticar: false })
}
