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

describe('paleta propia (C-25, spec identidad-visual "Paleta y tokens visuales")', () => {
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
    expect(css).toContain('--color-superficie: #f1f5f9')
    expect(css).toContain('--color-superficie-marca: #f0fdfa')
    expect(css).toContain('--color-borde: #e2e8f0')
    expect(css).toContain('--color-texto: #0f172a')
  })

  it('el modo oscuro usa la paleta del logo: azul medianoche, pizarra, bordes sutiles, turquesa y blanco hielo', async () => {
    const css = await leerIndexCss()
    const oscuro = css.slice(css.indexOf('.dark {'))

    expect(css).toContain('@custom-variant dark (&:where(.dark, .dark *));')
    expect(oscuro).toContain('--color-superficie: #0b132b')
    expect(oscuro).toContain('--color-tarjeta: #111c35')
    expect(oscuro).toContain('--color-tarjeta-suave: #16223e')
    expect(oscuro).toContain('--color-borde: #1e2e52')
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
