import { describe, expect, it } from 'vitest'

/** Fuentes del frontend como texto, sin este archivo (que nombra la paleta vieja a propósito). */
const fuentes = import.meta.glob<string>(['/src/**/*.{ts,tsx}', '!/src/components/marca/paleta.test.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
})

interface SistemaDeArchivos {
  readFileSync(ruta: string, codificacion: 'utf-8'): string
}

/**
 * Vitest no procesa CSS (el `?raw` llega vacío), así que la hoja se lee del disco, relativa a `frontend/`. Vitest corre
 * en Node, pero `tsconfig.app` no incluye sus tipos: el módulo se importa por nombre variable y se tipa a mano.
 */
async function leerIndexCss(): Promise<string> {
  const modulo = 'node:fs'
  const fs = (await import(/* @vite-ignore */ modulo)) as SistemaDeArchivos
  return fs.readFileSync('src/index.css', 'utf-8')
}

/** Valor de un token (`--color-x: #rrggbb`) dentro de un bloque de la hoja. */
function token(bloque: string, nombre: string): string {
  const encontrado = new RegExp(`--color-${nombre}: (#[0-9a-f]{6})`).exec(bloque)
  if (encontrado === null) {
    throw new Error(`Falta el token ${nombre}`)
  }
  return encontrado[1]
}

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

describe('paleta propia (C-25, spec identidad-visual "Paleta y tokens visuales")', () => {
  it('los campos editables se distinguen en los dos modos: borde 3:1 y placeholder 4.5:1 (WCAG 2.1 AA)', async () => {
    const css = await leerIndexCss()
    const claro = css.slice(0, css.indexOf('.dark {'))
    const oscuro = css.slice(css.indexOf('.dark {'))

    for (const bloque of [claro, oscuro]) {
      const campo = token(bloque, 'campo')
      expect(contraste(token(bloque, 'borde-campo'), campo)).toBeGreaterThanOrEqual(3)
      expect(contraste(token(bloque, 'borde-campo'), token(bloque, 'tarjeta'))).toBeGreaterThanOrEqual(3)
      expect(contraste(token(bloque, 'placeholder'), campo)).toBeGreaterThanOrEqual(4.5)
      expect(contraste(token(bloque, 'texto'), campo)).toBeGreaterThanOrEqual(4.5)
      expect(contraste(token(bloque, 'texto-suave'), token(bloque, 'superficie'))).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('no quedan clases de la paleta por defecto sky-*: los colores salen de los tokens marca-*', async () => {
    const conSky = Object.entries(fuentes)
      .filter(([, texto]) => /\bsky-\d/.test(texto))
      .map(([ruta]) => ruta)

    expect(Object.keys(fuentes).length).toBeGreaterThan(50)
    expect(conSky).toEqual([])
    expect(await leerIndexCss()).not.toMatch(/\bsky-\d/)
  })

  it('el tema define el primario, su hover y los tokens semánticos pedidos', async () => {
    const css = await leerIndexCss()

    expect(css).toContain('--color-marca-700: #0f766e')
    expect(css).toContain('--color-marca-800: #115e59')
    expect(css).toContain('--color-superficie: #e8eef5')
    expect(css).toContain('--color-superficie-marca: #f0fdfa')
    expect(css).toContain('--color-borde: #cbd5e1')
    expect(css).toContain('--color-campo: #f8fafc')
    expect(css).toContain('--color-texto: #0f172a')
  })

  it('el modo oscuro usa la paleta del logo: azul medianoche, pizarra, bordes sutiles, turquesa y blanco hielo', async () => {
    const css = await leerIndexCss()
    const oscuro = css.slice(css.indexOf('.dark {'))

    expect(css).toContain('@custom-variant dark (&:where(.dark, .dark *));')
    expect(oscuro).toContain('--color-superficie: #0b132b')
    expect(oscuro).toContain('--color-tarjeta: #111c35')
    expect(oscuro).toContain('--color-tarjeta-suave: #16223e')
    expect(oscuro).toContain('--color-borde: #2a3b5c')
    expect(oscuro).toContain('--color-acento: #2dd4bf')
    expect(oscuro).toContain('--color-texto: #f8fafc')
    expect(oscuro).toContain('--color-texto-suave: #94a3b8')
  })

  it('las pantallas no usan bg-white fijo (solo velos translúcidos bg-white/N sobre la barra siempre oscura)', () => {
    const conBlanco = Object.entries(fuentes)
      .filter(([ruta, texto]) => !ruta.endsWith('.test.tsx') && /\bbg-white\b(?!\/)/.test(texto))
      .map(([ruta]) => ruta)

    expect(conBlanco).toEqual([])
  })
})
