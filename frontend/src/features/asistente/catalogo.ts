import type { Rol } from '../auth/sesion'
import type { IntencionDelPaciente, IntencionDelPanel } from './intenciones'

/** Catálogo del asistente (C-26): preguntas rápidas del paciente y accesos directos del panel por rol. */

/** Chips de preguntas rápidas del paciente, en orden. */
export const PREGUNTAS_DEL_PACIENTE: [string, IntencionDelPaciente][] = [
  ['Prestaciones y duraciones', 'prestaciones'],
  ['Horario de atención', 'horario'],
  ['Anticipación para reservar o cancelar', 'anticipacion'],
  ['Cómo reservar', 'reservar'],
  ['Confirmar mi turno', 'confirmar'],
  ['Cancelar mi turno', 'cancelar'],
  ['Reprogramar mi turno', 'reprogramar'],
  ['Contacto', 'contacto'],
  ['Mis datos', 'privacidad'],
]

export interface Acceso {
  intencion: IntencionDelPanel
  texto: string
  ruta: string
  roles: Rol[]
}

/** Accesos directos que corresponden al rol, en el orden en que se muestran. */
export function accesosDe(rol: Rol): Acceso[] {
  const todos: Acceso[] = [
    { intencion: 'agenda', texto: rol === 'profesional' ? 'Mi agenda' : 'Agenda', ruta: '/panel/agenda', roles: ['administrador', 'recepcion', 'profesional'] },
    { intencion: 'cargar-turno', texto: 'Cargar turno o sobreturno', ruta: '/panel/agenda/nuevo-turno', roles: ['administrador', 'recepcion'] },
    { intencion: 'lista-espera', texto: 'Lista de espera', ruta: '/panel/lista-espera', roles: ['administrador', 'recepcion'] },
    { intencion: 'horarios', texto: 'Horarios y bloqueos', ruta: '/panel/horarios', roles: ['administrador'] },
    { intencion: 'guia', texto: 'Guía interactiva', ruta: `/manual?rol=${rol}&paso=1`, roles: ['administrador', 'recepcion', 'profesional'] },
  ]
  return todos.filter((acceso) => acceso.roles.includes(rol))
}
