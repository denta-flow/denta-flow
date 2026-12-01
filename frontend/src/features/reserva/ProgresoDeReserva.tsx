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
 * `aria-current="step"` y los completados lo dicen en texto, no solo con el color.
 */
export function ProgresoDeReserva({ paso }: { paso: PasoDeReserva }) {
  const actual = INDICE[paso]

  return (
    <ol aria-label="Progreso de la reserva" data-no-imprimir className="grid grid-cols-3 gap-2">
      {PASOS_VISUALES.map((nombre, i) => {
        const completado = i < actual
        const esActual = i === actual
        return (
          <li key={nombre} aria-current={esActual ? 'step' : undefined} className="flex flex-col gap-1.5">
            <span
              aria-hidden="true"
              className={`h-1.5 rounded-full ${completado || esActual ? 'bg-marca-700' : 'bg-slate-200'}`}
            />
            <span className="flex items-center gap-1.5 text-xs font-medium sm:text-sm">
              <span
                aria-hidden="true"
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[0.7rem] font-bold ${
                  completado
                    ? 'bg-marca-700 text-white'
                    : esActual
                      ? 'border-2 border-marca-700 text-marca-700'
                      : 'border border-slate-400 text-slate-600'
                }`}
              >
                {completado ? '✓' : i + 1}
              </span>
              <span className={esActual ? 'text-texto' : completado ? 'text-marca-800' : 'text-slate-600'}>
                {nombre}
                {completado && <span className="sr-only"> (completado)</span>}
              </span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}
