/** Pasos internos de la reserva (C-16); la barra los agrupa en tres pasos visuales (C-25, design D5). */
export type PasoDeReserva = 'prestacion' | 'profesional' | 'horario' | 'datos' | 'confirmacion'

const PASOS_VISUALES = ['Prestación', 'Profesional y horario', 'Tus datos'] as const

/** Índice del paso visual de cada sub-paso; la confirmación deja los tres completados. */
const INDICE: Record<PasoDeReserva, number> = {
  prestacion: 0,
  profesional: 1,
  horario: 1,
  datos: 2,
  confirmacion: 3,
}

/**
 * Barra de progreso de la reserva (spec identidad-visual "Reserva en tres pasos visuales"). El paso actual lleva
 * `aria-current="step"` y los completados lo dicen en texto, no solo con el color. En `/reservar` va dentro de la cabecera
 * fija (`enCabecera`), así el progreso queda siempre a la vista al desplazarse.
 */
export function ProgresoDeReserva({ paso, enCabecera = false }: { paso: PasoDeReserva; enCabecera?: boolean }) {
  const actual = INDICE[paso]

  return (
    <ol
      aria-label="Progreso de la reserva"
      data-no-imprimir
      className={`grid grid-cols-3 gap-2 ${enCabecera ? '' : 'rounded-2xl border border-borde bg-tarjeta p-3 shadow-sm'}`}
    >
      {PASOS_VISUALES.map((nombre, i) => {
        const completado = i < actual
        const esActual = i === actual
        return (
          <li key={nombre} aria-current={esActual ? 'step' : undefined} className="flex flex-col gap-2">
            <span className="flex items-center gap-2 text-xs font-medium sm:text-sm">
              <span
                aria-hidden="true"
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                  completado
                    ? 'bg-marca-700 text-white'
                    : esActual
                      ? 'bg-marca-700 text-white ring-4 ring-turquesa/25 dark:shadow-[0_0_14px_rgba(45,212,191,0.6)]'
                      : 'border border-slate-400 text-texto-suave'
                }`}
              >
                {completado ? '✓' : i + 1}
              </span>
              <span
                className={`leading-tight ${esActual ? 'font-semibold text-texto' : completado ? 'text-acento-fuerte' : 'text-texto-suave'}`}
              >
                {nombre}
                {completado && <span className="sr-only"> (completado)</span>}
              </span>
            </span>
            <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-slate-200">
              <span
                className={`block h-full rounded-full bg-linear-to-r from-marca-600 to-turquesa transition-all duration-500 motion-reduce:transition-none ${
                  completado ? 'w-full' : esActual ? 'w-1/2' : 'w-0'
                }`}
              />
            </span>
          </li>
        )
      })}
    </ol>
  )
}
