import { useId, type ReactNode } from 'react'
import type { Captura } from './capturas'

/** Foco visible compartido por todos los enlaces del manual (WCAG 2.4.7, design D5). */
export const CLASES_ENLACE =
  'rounded-sm font-semibold text-acento underline underline-offset-2 hover:text-acento-fuerte focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2'

interface SeccionDelManualProps {
  id: string
  titulo: string
  resumen: ReactNode
  children: ReactNode
}

/** Sección de un actor: región con nombre (h2), sus funciones y el retorno al índice. */
export function SeccionDelManual({ id, titulo, resumen, children }: SeccionDelManualProps) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="scroll-mt-4 border-t border-borde pt-8">
      <h2 id={`${id}-titulo`} className="text-2xl font-bold tracking-tight text-texto sm:text-3xl">
        {titulo}
      </h2>
      <p className="mt-2 text-base text-slate-800">{resumen}</p>
      <div className="mt-6 flex flex-col gap-8">{children}</div>
      <p className="mt-6">
        <a href="#indice" className={CLASES_ENLACE}>
          Volver al índice
        </a>
      </p>
    </section>
  )
}

interface FuncionDelManualProps {
  titulo: string
  /** Pasos en orden; se muestran como lista numerada. */
  pasos?: ReactNode[]
  /** Capturas ilustrativas: complementan los pasos, nunca los reemplazan (design D4). */
  capturas?: Captura[]
  children?: ReactNode
}

/** Una función del sistema: h3, explicación, pasos numerados y la captura opcional. */
export function FuncionDelManual({ titulo, pasos, capturas = [], children }: FuncionDelManualProps) {
  const idTitulo = useId()
  return (
    <article aria-labelledby={idTitulo} className="flex flex-col gap-3">
      <h3 id={idTitulo} className="text-lg font-semibold text-slate-900">
        {titulo}
      </h3>
      {children}
      {pasos !== undefined && (
        <ol className="list-decimal space-y-1.5 pl-6 text-base text-slate-800 marker:font-semibold">
          {pasos.map((paso, indice) => (
            <li key={indice}>{paso}</li>
          ))}
        </ol>
      )}
      {capturas.length > 0 && (
        <div className="flex flex-wrap gap-4">
          {capturas.map((captura) => (
            <CapturaDelManual key={captura.src} captura={captura} />
          ))}
        </div>
      )}
    </article>
  )
}

function CapturaDelManual({ captura }: { captura: Captura }) {
  return (
    <figure className={captura.formato === 'movil' ? 'max-w-xs' : 'w-full'}>
      <img
        src={captura.src}
        alt={captura.alt}
        width={captura.ancho}
        height={captura.alto}
        loading="lazy"
        decoding="async"
        className="h-auto max-w-full rounded-lg border border-borde bg-slate-50 shadow-sm"
      />
    </figure>
  )
}

/** Nombre de un botón o rótulo tal como aparece en pantalla. */
export function Boton({ children }: { children: ReactNode }) {
  return <strong className="font-semibold text-slate-900">"{children}"</strong>
}

/** Recuadro de aclaración (siempre con texto, nunca solo color). */
export function Nota({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-md border-l-4 border-acento bg-marca-50 p-3 text-sm text-slate-900">
      <span className="font-semibold">Importante: </span>
      {children}
    </p>
  )
}
