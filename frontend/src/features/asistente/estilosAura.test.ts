import { describe, expect, it } from 'vitest'
import { CLASES_OPCION_DE_AURA, COLORES_OPCION_DE_AURA, FONDOS_DEL_CHAT } from './estilosAura'

/**
 * Contraste de las opciones y sugerencias de Aura (C-26, spec asistente-virtual "Opciones legibles en los dos modos"):
 * texto 4.5:1 y borde 3:1 contra lo que tienen detrás (WCAG 2.1 AA), en reposo y al pasar el cursor.
 */

/** Contraste WCAG 2.1 entre dos colores #rrggbb. */
function contraste(a: string, b: string): number {
  const luminancia = (hex: string) => {
    const [r, g, v] = [1, 3, 5].map((i) => {
      const canal = parseInt(hex.slice(i, i + 2), 16) / 255
      return canal <= 0.03928 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * v
  }
  const [clara, oscura] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (clara + 0.05) / (oscura + 0.05)
}

describe('opciones y sugerencias de Aura', () => {
  it.each(['claro', 'oscuro'] as const)('en modo %s cumplen WCAG AA en reposo y al pasar el cursor', (modo) => {
    const colores = COLORES_OPCION_DE_AURA[modo]
    expect(contraste(colores.texto, colores.fondo)).toBeGreaterThanOrEqual(4.5)
    expect(contraste(colores.textoHover, colores.fondoHover)).toBeGreaterThanOrEqual(4.5)
    for (const detras of FONDOS_DEL_CHAT[modo]) {
      expect(contraste(colores.borde, detras)).toBeGreaterThanOrEqual(3)
    }
  })

  it('en modo claro usan fondo menta, borde verde petróleo de 1.5px, texto oscuro y hover petróleo con texto blanco', () => {
    expect(COLORES_OPCION_DE_AURA.claro).toEqual({
      fondo: '#F0FDFA',
      borde: '#0D9488',
      texto: '#115E59',
      fondoHover: '#0F766E',
      textoHover: '#FFFFFF',
    })
    expect(CLASES_OPCION_DE_AURA).toContain('border-[1.5px]')
    expect(CLASES_OPCION_DE_AURA).toContain('font-semibold')
    expect(CLASES_OPCION_DE_AURA).toContain('shadow-sm')
  })

  it('las clases usan exactamente los colores verificados', () => {
    const { claro, oscuro } = COLORES_OPCION_DE_AURA
    for (const clase of [
      `bg-[${claro.fondo}]`,
      `border-[${claro.borde}]`,
      `text-[${claro.texto}]`,
      `hover:bg-[${claro.fondoHover}]`,
      `hover:text-[${claro.textoHover}]`,
      `hover:border-[${claro.fondoHover}]`,
      `dark:bg-[${oscuro.fondo}]`,
      `dark:border-[${oscuro.borde}]`,
      `dark:text-[${oscuro.texto}]`,
      `dark:hover:bg-[${oscuro.fondoHover}]`,
      `dark:hover:text-[${oscuro.textoHover}]`,
    ]) {
      expect(CLASES_OPCION_DE_AURA.split(' ')).toContain(clase)
    }
  })
})
