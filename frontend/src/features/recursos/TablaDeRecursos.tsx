import type { ReactNode } from 'react'
import {
  CLASES_CELDA_DE_ENCABEZADO,
  CLASES_CONTENEDOR_DE_TABLA,
  CLASES_ENCABEZADO_DE_TABLA,
  CLASES_FILA_DE_TABLA,
} from '../../components/formulario/estilos'

interface TablaDeRecursosProps {
  etiqueta: string
  columnas: string[]
  children: ReactNode
}

/**
 * Tabla semántica que en el celular se apila como tarjetas por CSS (mismo patrón que usuarios): una sola
 * estructura para lectores de pantalla, tests y todos los anchos.
 */
export function TablaDeRecursos({ etiqueta, columnas, children }: TablaDeRecursosProps) {
  return (
    <div className={CLASES_CONTENEDOR_DE_TABLA}>
    <table role="table" aria-label={etiqueta} className="w-full text-left text-sm md:table">
      <thead className={CLASES_ENCABEZADO_DE_TABLA}>
        <tr role="row">
          {columnas.map((columna) => (
            <th key={columna} role="columnheader" scope="col" className={CLASES_CELDA_DE_ENCABEZADO}>
              {columna}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="flex flex-col gap-3 md:table-row-group">{children}</tbody>
    </table>
    </div>
  )
}

/** Fila que en el celular es una tarjeta con borde. */
export function FilaDeRecurso({ children }: { children: ReactNode }) {
  return (
    <tr
      role="row"
      className={CLASES_FILA_DE_TABLA}
    >
      {children}
    </tr>
  )
}
