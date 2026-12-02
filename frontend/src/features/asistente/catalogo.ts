import type { Rol } from '../auth/sesion'
import type { TemaDelPanel } from './motorConversacional'

/** Catálogo de Aura en el panel (C-26): accesos directos por rol y pantalla a la que lleva cada tema. */

/** Cómo se nombra cada rol en el saludo (los mismos nombres que la guía interactiva). */
export const NOMBRE_DEL_ROL: Record<Rol, string> = {
  administrador: 'Administrador del Sistema',
  recepcion: 'Área de Recepción',
  profesional: 'Profesional',
}

export interface Acceso {
  tema: TemaDelPanel
  texto: string
  ruta: string
  roles: Rol[]
}

function todosLosAccesos(rol: Rol): Acceso[] {
  return [
    { tema: 'agenda', texto: rol === 'profesional' ? 'Mi agenda' : 'Agenda', ruta: '/panel/agenda', roles: ['administrador', 'recepcion', 'profesional'] },
    { tema: 'cargar-turno', texto: 'Cargar turno o sobreturno', ruta: '/panel/agenda/nuevo-turno', roles: ['administrador', 'recepcion'] },
    { tema: 'lista-espera', texto: 'Lista de espera', ruta: '/panel/lista-espera', roles: ['administrador', 'recepcion'] },
    { tema: 'horarios', texto: 'Horarios y bloqueos', ruta: '/panel/horarios', roles: ['administrador'] },
    { tema: 'guia', texto: 'Guía interactiva', ruta: `/manual?rol=${rol}&paso=1`, roles: ['administrador', 'recepcion', 'profesional'] },
  ]
}

/** Accesos directos del saludo que corresponden al rol, en el orden en que se muestran. */
export function accesosDe(rol: Rol): Acceso[] {
  return todosLosAccesos(rol).filter((acceso) => acceso.roles.includes(rol))
}

/** Pantalla a la que lleva cada tema del panel (varios temas comparten pantalla). */
export function destinoDelTema(tema: TemaDelPanel, rol: Rol): { texto: string; ruta: string } {
  const porTema = (buscado: TemaDelPanel) => todosLosAccesos(rol).find((acceso) => acceso.tema === buscado) ?? todosLosAccesos(rol)[0]
  switch (tema) {
    case 'sobreturno':
      return porTema('cargar-turno')
    case 'bloqueo':
      return porTema('horarios')
    case 'resumen-hoy':
    case 'asistencia':
      return porTema('agenda')
    case 'ausentismo':
      return { texto: 'Ausentismo', ruta: '/panel/ausentismo' }
    case 'configuracion':
      return { texto: 'Configuración clínica', ruta: '/panel/configuracion' }
    default:
      return porTema(tema)
  }
}
