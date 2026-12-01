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
    expect(css).toContain('--color-superficie: #f8fafc')
    expect(css).toContain('--color-superficie-marca: #f0fdfa')
    expect(css).toContain('--color-borde: #e2e8f0')
    expect(css).toContain('--color-texto: #0f172a')
  })
})
