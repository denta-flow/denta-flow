import { useId, useState, type CSSProperties } from 'react'
import { CLASES_BOTON_PRIMARIO, CLASES_BOTON_SECUNDARIO, CLASES_TARJETA_MARCA } from '../../components/formulario/estilos'
import type { GuiaDeRol, PasoDeGuia } from './guias'

interface SimuladorDeRolProps {
  guia: GuiaDeRol
  /** Paso actual, desde 1. */
  paso: number
  alCambiarPaso: (paso: number) => void
}

const FOCO = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2'

/**
 * Recorrido paso a paso de un rol (C-26, design D6): barra de progreso, vista previa de la pantalla real con puntos de
 * atención numerados y la explicación de qué hacer. Los puntos tienen su lista equivalente en texto, así la guía se
 * entiende sin ver la imagen.
 */
export function SimuladorDeRol({ guia, paso, alCambiarPaso }: SimuladorDeRolProps) {
  const idTitulo = useId()
  const total = guia.pasos.length
  const actual = guia.pasos[paso - 1]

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
            aria-valuenow={paso}
            aria-valuetext={`Paso ${paso} de ${total}`}
            className="h-2.5 flex-1 overflow-hidden rounded-full bg-marca-100 dark:bg-white/10"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-marca-600 to-turquesa transition-[width] duration-300 motion-reduce:transition-none"
              style={{ width: `${(paso / total) * 100}%` }}
            />
          </div>
          <p aria-live="polite" className="shrink-0 text-sm font-semibold text-acento-fuerte dark:text-turquesa">
            Paso {paso} de {total}
          </p>
        </div>
        <ol aria-label="Pasos del recorrido" className="flex flex-wrap gap-2">
          {guia.pasos.map((item, indice) => (
            <li key={item.titulo}>
              <button
                type="button"
                aria-label={`Ir al paso ${indice + 1}: ${item.titulo}`}
                aria-current={indice + 1 === paso ? 'step' : undefined}
                onClick={() => alCambiarPaso(indice + 1)}
                className={`inline-flex h-8 min-w-8 items-center justify-center rounded-full border px-2 text-sm font-semibold transition-colors ${FOCO} ${
                  indice + 1 === paso
                    ? 'border-acento bg-marca-700 text-white'
                    : indice + 1 < paso
                      ? 'border-marca-200 bg-marca-50 text-acento-fuerte dark:border-turquesa/30 dark:bg-turquesa/10 dark:text-turquesa'
                      : 'border-borde bg-tarjeta text-texto-suave hover:border-acento'
                }`}
              >
                {indice + 1}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <PasoDelSimulador key={`${guia.nombre}-${paso}`} paso={actual} />

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-borde pt-4">
        <button type="button" disabled={paso <= 1} onClick={() => alCambiarPaso(paso - 1)} className={`${CLASES_BOTON_SECUNDARIO} disabled:cursor-not-allowed disabled:opacity-50`}>
          Anterior
        </button>
        <button type="button" disabled={paso >= total} onClick={() => alCambiarPaso(paso + 1)} className={CLASES_BOTON_PRIMARIO}>
          Siguiente
        </button>
      </div>
    </section>
  )
}

function PasoDelSimulador({ paso }: { paso: PasoDeGuia }) {
  const [activo, setActivo] = useState<number | null>(null)
  const idPuntos = useId()

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="flex flex-col gap-3">
        <h3 className="text-xl font-semibold text-texto">{paso.titulo}</h3>
        <VistaPrevia paso={paso} activo={activo} alElegir={(indice) => setActivo(activo === indice ? null : indice)} />
        <p role="status" aria-live="polite" className="min-h-6 text-sm text-texto">
          {activo !== null && (
            <>
              <span className="font-semibold">Punto {activo + 1}: </span>
              {paso.puntos[activo].texto}
            </>
          )}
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
          <ol aria-labelledby={idPuntos} className="mt-2 flex flex-col gap-2 text-sm text-texto">
            {paso.puntos.map((punto, indice) => (
              <li key={punto.texto} className="flex gap-2">
                <NumeroDePunto numero={indice + 1} activo={activo === indice} />
                <span>{punto.texto}</span>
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
        activo ? 'bg-amber-400 text-amber-950' : 'bg-marca-700 text-white'
      }`}
    >
      {numero}
    </span>
  )
}

interface VistaPreviaProps {
  paso: PasoDeGuia
  activo: number | null
  alElegir: (indice: number) => void
}

function BotonDePunto({ indice, texto, activo, alElegir, className = '', style }: {
  indice: number
  texto: string
  activo: boolean
  alElegir: (indice: number) => void
  className?: string
  style?: CSSProperties
}) {
  return (
    <button
      type="button"
      aria-label={`Punto ${indice + 1}: ${texto}`}
      aria-expanded={activo}
      onClick={() => alElegir(indice)}
      style={style}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-sm font-bold shadow-lg ${FOCO} ${
        activo ? 'bg-amber-400 text-amber-950 ring-4 ring-amber-400/40' : 'bg-marca-700 text-white ring-4 ring-turquesa/50'
      } ${className}`}
    >
      {indice + 1}
    </button>
  )
}

/** Captura real dentro de un marco de navegador o de celular, o una maqueta si la pantalla no tiene captura. */
function VistaPrevia({ paso, activo, alElegir }: VistaPreviaProps) {
  if (paso.captura !== undefined) {
    const movil = paso.captura.formato === 'movil'
    return (
      <figure
        className={`overflow-hidden border border-borde bg-tarjeta-suave shadow-lg ${
          movil ? 'mx-auto w-full max-w-xs rounded-[2rem] border-4 border-medianoche p-1.5' : 'w-full rounded-xl'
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
            src={paso.captura.src}
            alt={paso.captura.alt}
            width={paso.captura.ancho}
            height={paso.captura.alto}
            loading="lazy"
            decoding="async"
            className={`block h-auto w-full ${movil ? 'rounded-[1.5rem]' : ''}`}
          />
          {paso.puntos.map((punto, indice) => (
            <BotonDePunto
              key={punto.texto}
              indice={indice}
              texto={punto.texto}
              activo={activo === indice}
              alElegir={alElegir}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${punto.x}%`, top: `${punto.y}%` }}
            />
          ))}
        </div>
      </figure>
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
          <div
            key={punto.texto}
            className={`flex items-center gap-3 rounded-lg border border-dashed p-3 ${
              activo === indice ? 'border-amber-400 bg-amber-50 dark:bg-amber-400/10' : 'border-borde bg-tarjeta'
            }`}
          >
            <BotonDePunto indice={indice} texto={punto.texto} activo={activo === indice} alElegir={alElegir} />
            <span aria-hidden="true" className="h-3 flex-1 rounded-full bg-slate-200 dark:bg-white/10" />
          </div>
        ))}
      </div>
    </figure>
  )
}
