/** Mensaje de espera mientras Aura busca un dato. */
export function Cargando({ texto }: { texto: string }) {
  return <p className="text-texto-suave">{texto}</p>
}
