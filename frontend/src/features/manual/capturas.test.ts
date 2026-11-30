import { describe, expect, it } from 'vitest'
import { CAPTURAS } from './capturas'

/** Los WebP de `public/manual/` como data URI (Vite), para leer su cabecera sin APIs de Node. */
const ARCHIVOS = import.meta.glob<string>('../../../public/manual/*', { eager: true, query: '?inline', import: 'default' })

function archivo(src: string): string | undefined {
  return ARCHIVOS[`../../../public${src}`]
}

/** Formato, ancho y alto de un WebP extendido (VP8X), el que genera `npm run capturas-manual`. */
function dimensionesWebp(dataUri: string): { formato: string; ancho: number; alto: number } {
  const bytes = Uint8Array.from(atob(dataUri.split(',')[1]), (caracter) => caracter.charCodeAt(0))
  const texto = (desde: number) => String.fromCharCode(...bytes.slice(desde, desde + 4))
  const entero24 = (desde: number) => bytes[desde] + (bytes[desde + 1] << 8) + (bytes[desde + 2] << 16)
  return {
    formato: `${texto(0)}/${texto(8)}/${texto(12)}`,
    ancho: 1 + entero24(24),
    alto: 1 + entero24(27),
  }
}

describe('capturas del manual (tareas 4.1 y 4.2)', () => {
  it.each(Object.entries(CAPTURAS))('%s existe como WebP con las dimensiones declaradas', (_clave, captura) => {
    const contenido = archivo(captura.src)

    expect(contenido).toBeDefined()
    expect(dimensionesWebp(contenido ?? '')).toEqual({ formato: 'RIFF/WEBP/VP8X', ancho: captura.ancho, alto: captura.alto })
  })

  it('no quedan capturas huérfanas en public/manual', () => {
    const declaradas = Object.values(CAPTURAS).map((captura) => `../../../public${captura.src}`)

    expect(Object.keys(ARCHIVOS).sort()).toEqual([...declaradas].sort())
  })
})
