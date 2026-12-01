/**
 * Verificación de /manual (C-24, tareas 5.1 a 5.3): capturas de evidencia a 390×844 y 1440×900, recorrido por
 * teclado con foco visible, ausencia de scroll horizontal, imágenes cargadas con `alt` y auditoría axe-core
 * (WCAG 2.0/2.1 A y AA, incluye contraste).
 *
 * Uso: con la SPA levantada, `node scripts/verificar-manual.mjs <carpeta de evidencia>`.
 * URL por MANUAL_BASE_URL (por defecto http://localhost:5173). axe-core no es dependencia del repo: indicá su
 * `axe.min.js` con AXE_PATH; sin él, se omite solo esa auditoría.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from '@playwright/test'

const BASE = process.env.MANUAL_BASE_URL ?? 'http://localhost:5173'
const AXE = process.env.AXE_PATH
const SALIDA = resolve(process.argv[2] ?? 'evidencia')
const VISTAS = [
  { nombre: '390x844', viewport: { width: 390, height: 844 } },
  { nombre: '1440x900', viewport: { width: 1440, height: 900 } },
]

async function abrir(navegador, viewport, ruta) {
  const contexto = await navegador.newContext({ viewport, locale: 'es-AR' })
  await contexto.route('**/api/**', (r) => r.fulfill({ status: 404, json: {} }))
  const pagina = await contexto.newPage()
  await pagina.goto(`${BASE}${ruta}`)
  await pagina.getByRole('heading', { level: 1 }).first().waitFor()
  return pagina
}

/** Fuerza la carga de las capturas diferidas y espera a que todas terminen. */
async function cargarImagenes(pagina) {
  await pagina.evaluate(async () => {
    const imagenes = [...document.images]
    imagenes.forEach((imagen) => (imagen.loading = 'eager'))
    await Promise.all(imagenes.map((imagen) => (imagen.complete ? null : imagen.decode().catch(() => null))))
  })
}

async function auditarAxe(pagina) {
  if (AXE === undefined) return { omitida: 'AXE_PATH no definido' }
  await pagina.addScriptTag({ path: AXE })
  return pagina.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })
    return {
      version: window.axe.version,
      violaciones: r.violations.map((v) => ({ id: v.id, impacto: v.impact, nodos: v.nodes.map((n) => n.target.join(' ')) })),
      aprobadas: r.passes.map((p) => p.id),
      incompletas: r.incomplete.map((i) => ({ id: i.id, nodos: i.nodes.length })),
    }
  })
}

/** Recorre todo el manual con Tab y registra, por cada parada, su texto y si el foco se ve (anillo u outline). */
async function recorrerConTeclado(pagina) {
  const paradas = []
  for (let i = 0; i < 80; i++) {
    await pagina.keyboard.press('Tab')
    const parada = await pagina.evaluate(() => {
      const el = document.activeElement
      if (el === null || el === document.body) return null
      const estilo = getComputedStyle(el)
      const anillo = estilo.boxShadow !== 'none' && estilo.boxShadow !== ''
      const contorno = estilo.outlineStyle !== 'none' && parseFloat(estilo.outlineWidth) > 0
      return {
        texto: (el.textContent ?? '').trim().slice(0, 40),
        destino: el.getAttribute('href'),
        focoVisible: anillo || contorno,
        focusVisible: el.matches(':focus-visible'),
      }
    })
    if (parada === null) break
    if (paradas.length > 0 && paradas[0].texto === parada.texto && paradas[0].destino === parada.destino) break
    paradas.push(parada)
  }
  return paradas
}

async function saltoConEnter(pagina, id) {
  await pagina.evaluate(() => window.scrollTo(0, 0))
  const ancla = pagina.getByRole('navigation', { name: 'Índice del manual' }).locator(`a[href="#${id}"]`)
  await ancla.focus()
  await pagina.keyboard.press('Enter')
  await pagina.waitForTimeout(300)
  return pagina.evaluate((destino) => {
    const seccion = document.getElementById(destino)
    const arriba = seccion?.getBoundingClientRect().top ?? Number.NaN
    return { hash: location.hash, seccionArriba: Math.round(arriba), visible: arriba >= -1 && arriba < innerHeight }
  }, id)
}

await mkdir(SALIDA, { recursive: true })
const navegador = await chromium.launch({ channel: process.env.CI === undefined ? 'chrome' : undefined })
const informe = { fecha: new Date().toISOString(), base: BASE, vistas: {} }

for (const { nombre, viewport } of VISTAS) {
  const pagina = await abrir(navegador, viewport, '/manual')
  await pagina.screenshot({ path: resolve(SALIDA, `manual-${nombre}.png`) })
  await cargarImagenes(pagina)
  await pagina.screenshot({ path: resolve(SALIDA, `manual-${nombre}-completo.png`), fullPage: true })
  const medidas = await pagina.evaluate(() => ({
    anchoVentana: innerWidth,
    anchoDocumento: document.documentElement.scrollWidth,
    imagenes: [...document.images].map((img) => ({
      src: img.getAttribute('src'),
      alt: img.alt,
      cargada: img.complete && img.naturalWidth > 0,
      anchoMostrado: Math.round(img.getBoundingClientRect().width),
    })),
    encabezados: [...document.querySelectorAll('h1, h2, h3')].map((h) => `${h.tagName} ${h.textContent}`),
  }))
  const teclado = await recorrerConTeclado(pagina)
  const saltos = {}
  for (const id of ['paciente', 'recepcion', 'profesional', 'administrador']) {
    saltos[id] = await saltoConEnter(pagina, id)
  }
  await pagina.keyboard.press('Shift+Tab')
  const shiftTab = await pagina.evaluate(() => document.activeElement?.textContent?.trim() ?? null)
  const axe = await auditarAxe(pagina)
  informe.vistas[nombre] = {
    sinScrollHorizontal: medidas.anchoDocumento <= medidas.anchoVentana,
    ...medidas,
    teclado: { paradas: teclado.length, todasConFocoVisible: teclado.every((p) => p.focoVisible), detalle: teclado },
    saltosConEnter: saltos,
    shiftTabDesdeAdministrador: shiftTab,
    axe,
  }
  // Evidencia del foco visible: segunda parada de Tab (ancla "Paciente" del índice) en una carga nueva.
  await pagina.reload()
  await pagina.getByRole('heading', { level: 1 }).waitFor()
  await pagina.keyboard.press('Tab')
  await pagina.keyboard.press('Tab')
  await pagina.screenshot({ path: resolve(SALIDA, `manual-foco-visible-${nombre}.png`) })
  await pagina.context().close()
}

// La portada con el enlace "Manual de uso" también se audita (spec "Enlace desde la portada pública").
const portada = await abrir(navegador, VISTAS[0].viewport, '/')
await portada.screenshot({ path: resolve(SALIDA, 'portada-390x844.png') })
informe.portada = {
  sinScrollHorizontal: await portada.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  axe: await auditarAxe(portada),
}
await navegador.close()

await writeFile(resolve(SALIDA, 'accesibilidad.json'), `${JSON.stringify(informe, null, 2)}\n`)
const vistas = Object.entries(informe.vistas)
for (const [nombre, v] of vistas) {
  const violaciones = v.axe.violaciones?.length ?? 'omitida'
  console.log(
    `${nombre}: sin scroll horizontal=${v.sinScrollHorizontal} (${v.anchoDocumento}/${v.anchoVentana}), ` +
      `imágenes cargadas=${v.imagenes.filter((i) => i.cargada).length}/${v.imagenes.length}, ` +
      `paradas Tab=${v.teclado.paradas}, foco visible en todas=${v.teclado.todasConFocoVisible}, ` +
      `saltos OK=${Object.values(v.saltosConEnter).every((s) => s.visible)}, axe violaciones=${violaciones}`,
  )
}
console.log(`portada: sin scroll horizontal=${informe.portada.sinScrollHorizontal}, axe violaciones=${informe.portada.axe.violaciones?.length ?? 'omitida'}`)
