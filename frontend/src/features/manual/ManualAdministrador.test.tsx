import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ManualAdministrador } from './ManualAdministrador'

/** Spec manual-publico, "Sección del administrador". */
describe('ManualAdministrador (#administrador)', () => {
  function seccion() {
    render(<ManualAdministrador />)
    return screen.getByRole('region', { name: 'Administrador' })
  }

  function funcion(titulo: string) {
    return screen.getByRole('article', { name: titulo })
  }

  it('es la sección #administrador con sus funciones como h3', () => {
    const elemento = seccion()

    expect(elemento).toHaveAttribute('id', 'administrador')
    expect(within(elemento).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Administrar profesionales, sillones y prestaciones',
      'Horarios de atención y bloqueos',
      'Usuarios y roles',
      'Auditoría e historial de cada turno',
      'Parámetros del consultorio',
    ])
  })

  it('explica los recursos y la duración de las prestaciones', () => {
    seccion()
    const recursos = funcion('Administrar profesionales, sillones y prestaciones')

    expect(recursos).toHaveTextContent(/Profesionales/)
    expect(recursos).toHaveTextContent(/Sillones/)
    expect(recursos).toHaveTextContent(/Duración \(minutos\)/)
  })

  it('explica horarios y bloqueos, y que un bloqueo no cancela turnos ya tomados (DD-12)', () => {
    seccion()
    const horarios = funcion('Horarios de atención y bloqueos')

    expect(horarios).toHaveTextContent(/no cancela/i)
    expect(horarios).toHaveTextContent(/profesional, un sillón o todo el consultorio/i)
    expect(horarios).toHaveTextContent(/todavía no tiene una pantalla/i)
  })

  it('explica la gestión de usuarios con roles RBAC', () => {
    seccion()
    const usuarios = funcion('Usuarios y roles')

    expect(usuarios).toHaveTextContent(/Nuevo usuario/)
    expect(usuarios).toHaveTextContent(/Cambiar rol/)
    expect(usuarios).toHaveTextContent(/Blanquear contraseña/)
    expect(usuarios).toHaveTextContent(/Desactivar/)
  })

  it('explica el historial inmutable de auditoría', () => {
    seccion()
    const auditoria = funcion('Auditoría e historial de cada turno')

    expect(auditoria).toHaveTextContent(/Ver historial/)
    expect(auditoria).toHaveTextContent(/no se puede modificar ni borrar/i)
  })

  it('explica los parámetros: anticipación mínima, aviso de privacidad, recordatorios y plantilla de WhatsApp', () => {
    seccion()
    const parametros = funcion('Parámetros del consultorio')

    expect(parametros).toHaveTextContent(/anticipación mínima/i)
    expect(parametros).toHaveTextContent(/aviso de privacidad/i)
    expect(parametros).toHaveTextContent(/recordatorio/i)
    expect(parametros).toHaveTextContent(/plantilla.*WhatsApp/i)
  })
})
