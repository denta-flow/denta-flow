import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import indexHtml from '../../../index.html?raw'
import { CLAVE_TEMA, resolverTemaInicial } from '../../lib/tema'
import { ThemeToggle } from './ThemeToggle'

describe('selector de modo claro / oscuro (C-25, spec identidad-visual "Selector de modo claro y oscuro")', () => {
  it('alterna la clase .dark en <html> y guarda la elección en localStorage', async () => {
    const usuario = userEvent.setup()
    render(<ThemeToggle />)

    const boton = screen.getByRole('button', { name: 'Cambiar a modo oscuro' })
    expect(document.documentElement).not.toHaveClass('dark')

    await usuario.click(boton)
    expect(document.documentElement).toHaveClass('dark')
    expect(localStorage.getItem(CLAVE_TEMA)).toBe('oscuro')
    expect(screen.getByRole('button', { name: 'Cambiar a modo claro' })).toBe(boton)

    await usuario.click(boton)
    expect(document.documentElement).not.toHaveClass('dark')
    expect(localStorage.getItem(CLAVE_TEMA)).toBe('claro')
    expect(boton).toHaveAccessibleName('Cambiar a modo oscuro')
  })

  it('arranca en oscuro si <html> ya tiene .dark (lo pone el script de index.html)', () => {
    document.documentElement.classList.add('dark')
    render(<ThemeToggle />)

    expect(screen.getByRole('button', { name: 'Cambiar a modo claro' })).toBeInTheDocument()
  })

  it('dos selectores en pantalla quedan sincronizados', async () => {
    const usuario = userEvent.setup()
    render(
      <>
        <ThemeToggle />
        <ThemeToggle sobreOscuro />
      </>,
    )

    await usuario.click(screen.getAllByRole('button', { name: 'Cambiar a modo oscuro' })[0])
    expect(screen.getAllByRole('button', { name: 'Cambiar a modo claro' })).toHaveLength(2)
  })

  it.each([
    ['oscuro', false, 'oscuro'],
    ['claro', true, 'claro'],
    [null, true, 'oscuro'],
    [null, false, 'claro'],
    ['cualquiera', false, 'claro'],
  ] as const)('guardado %s y sistema oscuro %s → %s', (guardado, sistemaOscuro, esperado) => {
    expect(resolverTemaInicial(guardado, sistemaOscuro)).toBe(esperado)
  })

  it('index.html aplica el tema guardado antes de cargar la app, para que no parpadee', () => {
    const script = indexHtml.indexOf(CLAVE_TEMA)
    expect(script).toBeGreaterThan(-1)
    expect(script).toBeLessThan(indexHtml.indexOf('/src/main.tsx'))
    expect(indexHtml).toContain("classList.add('dark')")
  })
})
