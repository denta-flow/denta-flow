import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import { CLASES_BOTON_PRIMARIO, CLASES_BOTON_SECUNDARIO, CLASES_TARJETA_MARCA } from '../../components/formulario/estilos'
import type { GuiaDeRol, PasoDeGuia } from './guias'

interface SimuladorDeRolProps {
  guia: GuiaDeRol
  /** Paso actual, desde 1. */
  paso: number
  alCambiarPaso: (paso: number) => void
  /** "Elegir otro rol" desde el cierre: la página cierra el recorrido y lleva el foco a las tarjetas. */
  alElegirOtroRol: () => void
}

const FOCO = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2'

/**
 * Recorrido paso a paso de un rol (C-26, design D6): barra de progreso, vista previa de la pantalla real con puntos de
 * atención numerados que abren un mensaje flotante, la explicación de qué hacer y, al final, el cierre del recorrido.
 * Los puntos tienen su lista equivalente en texto, así la guía se entiende sin ver la imagen.
 */
export function SimuladorDeRol({ guia, paso, alCambiarPaso, alElegirOtroRol }: SimuladorDeRolProps) {
  const idTitulo = useId()
  const [terminado, setTerminado] = useState(false)
  const total = guia.pasos.length
  const actual = guia.pasos[paso - 1]
  const avance = terminado ? total : paso

  function irA(nuevo: number) {
    setTerminado(false)
    alCambiarPaso(nuevo)
  }

  return (
    <section id="recorrido" aria-labelledby={idTitulo} className={`${CLASES_TARJETA_MARCA} scroll-mt-24 flex flex-col gap-5 p-4 sm:p-6`}>
      <div className="flex flex-col gap-3">
        <h2 id={idTitulo} className="text-2xl font-bold tracking-tight text-texto">
          Recorrido: {guia.nombre}
        </h2>
        <div className="flex items-center gap-3">
          <div
            role="progressbar"
            aria-label="Progreso de la guía"
            aria-valuemin={1}
            aria-valuemax={total}
            aria-valuenow={avance}
            aria-valuetext={terminado ? 'Recorrido completado' : `Paso ${paso} de ${total}`}
            className="h-2.5 flex-1 overflow-hidden rounded-full bg-marca-100 dark:bg-white/10"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-marca-600 to-turquesa transition-[width] duration-300 motion-reduce:transition-none"
              style={{ width: `${(avance / total) * 100}%` }}
            />
          </div>
          <p aria-live="polite" className="shrink-0 text-sm font-semibold text-acento-fuerte dark:text-turquesa">
            {terminado ? 'Recorrido completado' : `Paso ${paso} de ${total}`}
          </p>
        </div>
        <ol aria-label="Pasos del recorrido" className="flex flex-wrap gap-2">
          {guia.pasos.map((item, indice) => {
            const numero = indice + 1
            const visto = terminado || numero < paso
            return (
              <li key={item.titulo}>
                <button
                  type="button"
                  aria-label={`Ir al paso ${numero}: ${item.titulo}`}
                  aria-current={!terminado && numero === paso ? 'step' : undefined}
                  onClick={() => irA(numero)}
                  className={`inline-flex h-8 min-w-8 items-center justify-center rounded-full border px-2 text-sm font-semibold transition-colors ${FOCO} ${
                    !terminado && numero === paso
                      ? 'border-acento bg-marca-700 text-white'
                      : visto
                        ? 'border-marca-200 bg-marca-50 text-acento-fuerte dark:border-turquesa/30 dark:bg-turquesa/10 dark:text-turquesa'
                        : 'border-borde bg-tarjeta text-texto-suave hover:border-acento'
                  }`}
                >
                  {numero}
                </button>
              </li>
            )
          })}
        </ol>
      </div>

      {terminado ? (
        <CierreDelRecorrido guia={guia} alRepetir={() => irA(1)} alElegirOtroRol={alElegirOtroRol} />
      ) : (
        <>
          <PasoDelSimulador key={`${guia.nombre}-${paso}`} paso={actual} />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-borde pt-4">
            <button
              type="button"
              disabled={paso <= 1}
              onClick={() => irA(paso - 1)}
              className={`${CLASES_BOTON_SECUNDARIO} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              Anterior
            </button>
            {paso < total ? (
              <button type="button" onClick={() => irA(paso + 1)} className={CLASES_BOTON_PRIMARIO}>
                Siguiente
              </button>
            ) : (
              <button type="button" onClick={() => setTerminado(true)} className={CLASES_BOTON_PRIMARIO}>
                <span aria-hidden="true">✓ </span>
                Finalizar recorrido
              </button>
            )}
          </div>
        </>
      )}
    </section>
  )
}

function CierreDelRecorrido({ guia, alRepetir, alElegirOtroRol }: { guia: GuiaDeRol; alRepetir: () => void; alElegirOtroRol: () => void }) {
  const titulo = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    titulo.current?.focus()
  }, [])

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-8 text-center dark:border-emerald-400/30 dark:bg-emerald-400/10">
      <span aria-hidden="true" className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg">
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      </span>
      <h3 ref={titulo} tabIndex={-1} className="text-2xl font-bold text-texto focus:outline-none">
        ¡Recorrido completado!
      </h3>
      <p className="max-w-xl text-texto">
        Ya recorriste los {guia.pasos.length} pasos de {guia.nombre}. Probalo en la pantalla real ({guia.destino.texto}),
        repetí el recorrido o elegí otro rol.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link to={guia.destino.ruta} className={CLASES_BOTON_PRIMARIO}>
          Ir a probar esta sección
        </Link>
        <button type="button" onClick={alRepetir} className={CLASES_BOTON_SECUNDARIO}>
          Repetir recorrido
        </button>
        <button type="button" onClick={alElegirOtroRol} className={CLASES_BOTON_SECUNDARIO}>
          Elegir otro rol
        </button>
      </div>
    </div>
  )
}

function PasoDelSimulador({ paso }: { paso: PasoDeGuia }) {
  const [activo, setActivo] = useState<number | null>(null)
  const marcadores = useRef<(HTMLButtonElement | null)[]>([])
  const idPuntos = useId()

  function cerrar(devolverFoco: boolean) {
    const anterior = activo
    setActivo(null)
    if (devolverFoco && anterior !== null) {
      marcadores.current[anterior]?.focus()
    }
  }

  function alPresionarTecla(evento: KeyboardEvent) {
    if (evento.key === 'Escape' && activo !== null) {
      evento.stopPropagation()
      cerrar(true)
    }
  }

  const mensaje =
    activo === null ? null : (
      <MensajeDelPunto
        numero={activo + 1}
        total={paso.puntos.length}
        texto={paso.puntos[activo].texto}
        alSiguiente={() => setActivo(activo + 1)}
        alCerrar={() => cerrar(true)}
      />
    )

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" onKeyDown={alPresionarTecla}>
      <div className="flex flex-col gap-3">
        <h3 className="text-xl font-semibold text-texto">{paso.titulo}</h3>
        <p className="inline-flex items-center gap-2 self-start rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-sm font-medium text-amber-950 dark:border-amber-400/40 dark:bg-amber-400/10 dark:text-amber-100">
          <span aria-hidden="true">💡</span>
          Tocá los números pulsantes sobre la pantalla para ver qué hace cada sector
        </p>
        <VistaPrevia
          paso={paso}
          activo={activo}
          marcadores={marcadores}
          mensaje={mensaje}
          alElegir={(indice) => setActivo(activo === indice ? null : indice)}
        />
        <p role="status" className="sr-only">
          {activo !== null && `Punto ${activo + 1}: ${paso.puntos[activo].texto}`}
        </p>
      </div>
      <div className="flex flex-col gap-4">
        <p className="text-base text-texto">{paso.explicacion}</p>
        <div className="rounded-xl border border-marca-200 bg-marca-50/70 p-4 dark:border-turquesa/30 dark:bg-turquesa/10">
          <p className="font-semibold text-acento-fuerte dark:text-turquesa">Qué hacer</p>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-texto marker:font-semibold">
            {paso.acciones.map((accion) => (
              <li key={accion}>{accion}</li>
            ))}
          </ol>
        </div>
        <div>
          <p id={idPuntos} className="text-sm font-semibold text-texto">
            Puntos de atención
          </p>
          <ol aria-labelledby={idPuntos} className="mt-2 flex flex-col gap-1.5 text-sm text-texto">
            {paso.puntos.map((punto, indice) => (
              <li key={punto.texto} aria-current={activo === indice ? 'true' : undefined}>
                <button
                  type="button"
                  aria-label={`Mostrar el punto ${indice + 1} en la pantalla`}
                  onClick={() => setActivo(activo === indice ? null : indice)}
                  className={`flex w-full gap-2 rounded-lg p-1.5 text-left transition-colors ${FOCO} ${
                    activo === indice ? 'bg-amber-100 dark:bg-amber-400/15' : 'hover:bg-tarjeta-suave'
                  }`}
                >
                  <NumeroDePunto numero={indice + 1} activo={activo === indice} />
                  <span>{punto.texto}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        {paso.nota !== undefined && (
          <p className="rounded-xl border-l-4 border-amber-500 bg-amber-50 p-3 text-sm text-amber-950 dark:bg-amber-400/10 dark:text-amber-100">
            <span className="font-semibold">Importante: </span>
            {paso.nota}
          </p>
        )}
      </div>
    </div>
  )
}

function NumeroDePunto({ numero, activo }: { numero: number; activo: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
        activo ? 'bg-marca-700 text-white' : 'bg-amber-400 text-slate-950'
      }`}
    >
      {numero}
    </span>
  )
}

interface MensajeDelPuntoProps {
  numero: number
  total: number
  texto: string
  alSiguiente: () => void
  alCerrar: () => void
}

/** Mensaje flotante de un punto: su explicación y el paso al siguiente punto (o "Cerrar" en el último). */
function MensajeDelPunto({ numero, total, texto, alSiguiente, alCerrar }: MensajeDelPuntoProps) {
  const idTitulo = useId()
  const accion = useRef<HTMLButtonElement>(null)
  const ultimo = numero >= total

  useEffect(() => {
    accion.current?.focus({ preventScroll: true })
  }, [numero])

  return (
    <div
      role="dialog"
      aria-labelledby={idTitulo}
      data-mensaje-punto
      className="z-10 flex w-72 max-w-[calc(100%-0.5rem)] scroll-mt-24 scroll-mb-28 flex-col gap-2 rounded-xl border border-amber-300 bg-tarjeta p-3 text-left text-sm text-texto shadow-2xl ring-1 ring-black/5 dark:border-amber-400/40"
    >
      <div className="flex items-start justify-between gap-2">
        <p id={idTitulo} className="font-bold text-acento-fuerte dark:text-turquesa">
          Punto {numero} de {total}
        </p>
        <button
          type="button"
          aria-label="Cerrar el punto"
          onClick={alCerrar}
          className={`-m-1 inline-flex h-7 w-7 items-center justify-center rounded-full text-texto-suave hover:bg-tarjeta-suave ${FOCO}`}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      <p>{texto}</p>
      <button
        ref={accion}
        type="button"
        onClick={ultimo ? alCerrar : alSiguiente}
        className={`self-end rounded-full bg-marca-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-marca-800 ${FOCO}`}
      >
        {ultimo ? (
          'Cerrar'
        ) : (
          <>
            Siguiente punto<span aria-hidden="true"> →</span>
          </>
        )}
      </button>
    </div>
  )
}

interface VistaPreviaProps {
  paso: PasoDeGuia
  activo: number | null
  marcadores: RefObject<(HTMLButtonElement | null)[]>
  mensaje: ReactNode
  alElegir: (indice: number) => void
}

function Marcador({ indice, texto, activo, alElegir, refDelBoton, className = '', style }: {
  indice: number
  texto: string
  activo: boolean
  alElegir: (indice: number) => void
  refDelBoton: (boton: HTMLButtonElement | null) => void
  className?: string
  style?: CSSProperties
}) {
  return (
    <button
      ref={refDelBoton}
      type="button"
      aria-label={`Punto ${indice + 1}: ${texto}`}
      aria-expanded={activo}
      onClick={() => alElegir(indice)}
      style={style}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-sm font-extrabold shadow-[0_0_0_4px_rgba(251,191,36,0.35),0_8px_20px_-4px_rgba(15,23,42,0.5)] ${FOCO} ${
        activo ? 'z-20 bg-marca-700 text-white' : 'bg-amber-400 text-slate-950 hover:scale-110 motion-reduce:hover:scale-100'
      } ${className}`}
    >
      {!activo && (
        <span aria-hidden="true" className="absolute inset-0 rounded-full bg-amber-400/70 motion-safe:animate-ping" />
      )}
      <span className="relative">{indice + 1}</span>
    </button>
  )
}

/**
 * Ubica el mensaje junto al marcador, dentro del ancho de la vista previa: debajo si entra, si no arriba. Se mide
 * antes de pintar y se escribe el estilo directo en el nodo, así no hay un render extra ni un salto visible.
 */
function useUbicarMensaje(
  activo: number | null,
  paso: PasoDeGuia,
  envoltorio: RefObject<HTMLDivElement | null>,
  imagen: RefObject<HTMLImageElement | null>,
) {
  useLayoutEffect(() => {
    if (activo === null) {
      return
    }
    function ubicar() {
      const caja = envoltorio.current
      const foto = imagen.current
      const nodo = caja?.querySelector<HTMLElement>('[data-mensaje-punto]')
      if (caja === null || foto === null || nodo === null || nodo === undefined || activo === null) {
        return
      }
      const rectCaja = caja.getBoundingClientRect()
      const rectFoto = foto.getBoundingClientRect()
      const punto = paso.puntos[activo]
      const x = rectFoto.left - rectCaja.left + (rectFoto.width * punto.x) / 100
      const y = rectFoto.top - rectCaja.top + (rectFoto.height * punto.y) / 100
      const ancho = nodo.offsetWidth
      const alto = nodo.offsetHeight
      const izquierda = Math.max(4, Math.min(x - ancho / 2, rectCaja.width - ancho - 4))
      const abajo = y + 24 + alto <= rectCaja.height || y - 24 - alto < 0
      nodo.style.left = `${izquierda}px`
      nodo.style.top = `${abajo ? y + 24 : y - 24 - alto}px`
      nodo.scrollIntoView?.({ block: 'nearest' })
    }
    ubicar()
    window.addEventListener('resize', ubicar)
    return () => window.removeEventListener('resize', ubicar)
  }, [activo, paso, envoltorio, imagen])
}

/** Captura real dentro de un marco de navegador o de celular, o una maqueta si la pantalla no tiene captura. */
function VistaPrevia({ paso, activo, marcadores, mensaje, alElegir }: VistaPreviaProps) {
  const envoltorio = useRef<HTMLDivElement>(null)
  const imagen = useRef<HTMLImageElement>(null)
  useUbicarMensaje(paso.captura === undefined ? null : activo, paso, envoltorio, imagen)

  if (paso.captura !== undefined) {
    const movil = paso.captura.formato === 'movil'
    return (
      <div ref={envoltorio} className={`relative ${movil ? 'mx-auto w-full max-w-xs' : 'w-full'}`}>
        <figure
          className={`overflow-hidden border border-borde bg-tarjeta-suave shadow-lg ${
            movil ? 'rounded-[2rem] border-4 border-medianoche p-1.5' : 'rounded-xl'
          }`}
        >
          {!movil && (
            <div aria-hidden="true" className="flex items-center gap-1.5 border-b border-borde bg-tarjeta px-3 py-2">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <span className="ml-3 truncate rounded-md bg-tarjeta-suave px-2 py-0.5 text-xs text-texto-suave">dentaflow</span>
            </div>
          )}
          <div className="relative">
            <img
              ref={imagen}
              src={paso.captura.src}
              alt={paso.captura.alt}
              width={paso.captura.ancho}
              height={paso.captura.alto}
              loading="lazy"
              decoding="async"
              className={`block h-auto w-full ${movil ? 'rounded-[1.5rem]' : ''}`}
            />
            {paso.puntos.map((punto, indice) => (
              <Marcador
                key={punto.texto}
                indice={indice}
                texto={punto.texto}
                activo={activo === indice}
                alElegir={alElegir}
                refDelBoton={(boton) => {
                  marcadores.current[indice] = boton
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${punto.x}%`, top: `${punto.y}%` }}
              />
            ))}
          </div>
        </figure>
        {mensaje !== null && <div className="[&>[data-mensaje-punto]]:absolute">{mensaje}</div>}
      </div>
    )
  }
  return (
    <figure className="w-full overflow-hidden rounded-xl border border-borde bg-tarjeta-suave shadow-lg">
      <div aria-hidden="true" className="flex items-center gap-1.5 border-b border-borde bg-tarjeta px-3 py-2">
        <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
      </div>
      <div className="flex flex-col gap-3 p-4">
        <p className="font-semibold text-texto">{paso.maqueta}</p>
        {paso.puntos.map((punto, indice) => (
          <div key={punto.texto} className="flex flex-col gap-2">
            <div
              className={`relative flex items-center gap-3 rounded-lg border border-dashed p-3 ${
                activo === indice ? 'border-amber-400 bg-amber-50 dark:bg-amber-400/10' : 'border-borde bg-tarjeta'
              }`}
            >
              <Marcador
                indice={indice}
                texto={punto.texto}
                activo={activo === indice}
                alElegir={alElegir}
                refDelBoton={(boton) => {
                  marcadores.current[indice] = boton
                }}
                className="relative"
              />
              <span aria-hidden="true" className="h-3 flex-1 rounded-full bg-slate-200 dark:bg-white/10" />
            </div>
            {activo === indice && mensaje}
          </div>
        ))}
      </div>
    </figure>
  )
}
