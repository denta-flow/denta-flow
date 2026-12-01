/**
 * Modo claro / modo oscuro (C-25). La elección se guarda en `localStorage` (`dentaflow-tema`) y se aplica con la clase
 * `.dark` en <html>. El script inline de `index.html` repite `resolverTemaInicial` antes de que React pinte, para que
 * no haya parpadeo al recargar: si se cambia la regla acá, cambiarla también allá.
 */
export type Tema = 'claro' | 'oscuro'

export const CLAVE_TEMA = 'dentaflow-tema'

/** Sin elección guardada, se sigue la preferencia del sistema operativo. */
export function resolverTemaInicial(guardado: string | null, sistemaPrefiereOscuro: boolean): Tema {
  if (guardado === 'oscuro' || guardado === 'claro') {
    return guardado
  }
  return sistemaPrefiereOscuro ? 'oscuro' : 'claro'
}

export function temaActual(): Tema {
  return document.documentElement.classList.contains('dark') ? 'oscuro' : 'claro'
}

const oyentes = new Set<() => void>()

/** Para `useSyncExternalStore`: todos los selectores de la pantalla se enteran del cambio. */
export function suscribirseAlTema(oyente: () => void): () => void {
  oyentes.add(oyente)
  return () => oyentes.delete(oyente)
}

export function aplicarTema(tema: Tema): void {
  document.documentElement.classList.toggle('dark', tema === 'oscuro')
  try {
    localStorage.setItem(CLAVE_TEMA, tema)
  } catch {
    // Navegación privada sin almacenamiento: el tema vale hasta recargar.
  }
  oyentes.forEach((oyente) => oyente())
}
