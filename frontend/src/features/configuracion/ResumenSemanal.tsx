import { useId } from 'react'
import { NOMBRES_DE_DIA, type DiaSemana, type Horario } from './api'
import { horarioPorDia } from './esquemas'

/** Días que muestra el resumen: el consultorio no atiende los domingos. */
const DIAS: { dia: DiaSemana; corto: string }[] = [
  { dia: 'LUNES', corto: 'Lun' },
  { dia: 'MARTES', corto: 'Mar' },
  { dia: 'MIERCOLES', corto: 'Mié' },
  { dia: 'JUEVES', corto: 'Jue' },
  { dia: 'VIERNES', corto: 'Vie' },
  { dia: 'SABADO', corto: 'Sáb' },
]

function minutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number)
  return h * 60 + m
}

function horasLegibles(totalMinutos: number): string {
  const horas = totalMinutos / 60
  return `${Number.isInteger(horas) ? horas : horas.toFixed(1).replace('.', ',')} h`
}

/**
 * Resumen semanal compacto (C-26): una fila por día, de lunes a sábado, con los bloques de atención dibujados sobre
 * una regla horaria, más las horas totales. Cada fila tiene su lectura en texto, así no depende de ver las barras.
 */
export function ResumenSemanal({ horarios, nombre }: { horarios: Horario[]; nombre: string }) {
  const idTitulo = useId()
  const porDia = horarioPorDia(horarios)
  const visibles = DIAS.flatMap(({ dia }) => porDia[dia])
  const desde = Math.min(8 * 60, ...visibles.map((franja) => minutos(franja.inicio)))
  const hasta = Math.max(20 * 60, ...visibles.map((franja) => minutos(franja.fin)))
  const rango = hasta - desde
  const total = visibles.reduce((suma, franja) => suma + minutos(franja.fin) - minutos(franja.inicio), 0)
  const diasConAtencion = DIAS.filter(({ dia }) => porDia[dia].length > 0).length
  const marcas = Array.from({ length: Math.floor(rango / 120) + 1 }, (_, i) => desde + i * 120)

  return (
    <section aria-labelledby={idTitulo} className="rounded-xl border border-borde bg-tarjeta-suave p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id={idTitulo} className="font-semibold text-texto">
          <span className="sr-only">Resumen semanal de {nombre}</span>
          <span aria-hidden="true">Resumen de la semana</span>
        </h3>
        <p className="text-sm text-texto-suave">
          <span className="font-semibold text-acento">{horasLegibles(total)} por semana</span> ·{' '}
          {diasConAtencion === 1 ? '1 día con atención' : `${diasConAtencion} días con atención`}
        </p>
      </div>
      <div className="mt-3 grid grid-cols-[2.5rem_1fr] gap-x-2">
        <span aria-hidden="true" />
        <div aria-hidden="true" className="relative mb-1 h-4 text-[0.65rem] text-texto-suave tabular-nums">
          {marcas.map((marca) => (
            <span key={marca} className="absolute -translate-x-1/2" style={{ left: `${((marca - desde) / rango) * 100}%` }}>
              {String(marca / 60).padStart(2, '0')}
            </span>
          ))}
        </div>
      </div>
      <ul className="flex flex-col gap-1.5">
        {DIAS.map(({ dia, corto }) => {
          const franjas = porDia[dia]
          const lectura =
            franjas.length === 0
              ? `${NOMBRES_DE_DIA[dia]}: sin atención`
              : `${NOMBRES_DE_DIA[dia]}: ${franjas.map((franja) => `${franja.inicio}–${franja.fin}`).join(' y ')}`
          return (
            <li key={dia} aria-label={lectura} className="grid grid-cols-[2.5rem_1fr] items-center gap-x-2">
              <span data-dia aria-hidden="true" className="text-xs font-semibold text-texto">
                {corto}
              </span>
              <div aria-hidden="true" className="relative h-5 overflow-hidden rounded-md bg-marca-50 dark:bg-white/5">
                {marcas.slice(1, -1).map((marca) => (
                  <span
                    key={marca}
                    className="absolute inset-y-0 w-px bg-borde"
                    style={{ left: `${((marca - desde) / rango) * 100}%` }}
                  />
                ))}
                {franjas.map((franja) => (
                  <span
                    key={franja.id}
                    title={`${franja.inicio}–${franja.fin}`}
                    className="absolute inset-y-0.5 rounded bg-gradient-to-r from-marca-600 to-turquesa"
                    style={{
                      left: `${((minutos(franja.inicio) - desde) / rango) * 100}%`,
                      width: `${((minutos(franja.fin) - minutos(franja.inicio)) / rango) * 100}%`,
                    }}
                  />
                ))}
                {franjas.length === 0 && (
                  <span className="absolute inset-0 flex items-center pl-2 text-[0.65rem] text-texto-suave">Sin atención</span>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
