import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CLASES_TARJETA_DE_CUENTA } from '../../components/formulario/estilos'
import { leerErrorDeApi } from '../../lib/erroresApi'
import { verificarEmail } from './api'
import { LayoutDeCuenta } from './LayoutDeCuenta'
import { EnlaceAIngresar } from './RecuperarContrasenaPage'

const VOLVER = { ruta: '/ingresar', texto: 'Volver a ingresar' }
const ENLACE_INCOMPLETO =
  'El enlace está incompleto. Abrí el enlace completo del correo o pedile al administrador que te lo reenvíe.'

const CLASES_ERROR = 'rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-800'
const CLASES_EXITO = 'rounded-md border border-emerald-600 bg-emerald-50 p-3 text-sm text-emerald-900'

/**
 * C-32, spec verificacion-email-personal: confirma el email del personal con el token del enlace. Llama a la API una
 * sola vez al cargar (el `useRef` evita el segundo llamado del doble montaje de StrictMode) y anuncia el resultado en
 * una región `aria-live`. Sin token no llama a la API.
 */
export function VerificarEmailPage() {
  const [parametros] = useSearchParams()
  const token = parametros.get('token')?.trim() ?? ''
  const pedido = useRef(false)
  const { mutate, isSuccess, isError, error } = useMutation({ mutationFn: verificarEmail })

  useEffect(() => {
    if (token === '' || pedido.current) {
      return
    }
    pedido.current = true
    mutate(token)
  }, [token, mutate])

  return (
    <LayoutDeCuenta
      titulo="Verificá tu email"
      subtitulo="Confirmamos que el email es tuyo antes de que ingreses al panel."
      volverA={VOLVER}
    >
      <div data-testid="estado-verificacion" aria-live="polite" className={CLASES_TARJETA_DE_CUENTA}>
        {token === '' ? (
          <p role="alert" className={CLASES_ERROR}>
            {ENLACE_INCOMPLETO}
          </p>
        ) : isSuccess ? (
          <>
            <p role="status" className={CLASES_EXITO}>
              Listo: tu email quedó confirmado. Ya podés ingresar al panel.
            </p>
            <EnlaceAIngresar texto="Ingresar" />
          </>
        ) : isError ? (
          <p role="alert" className={CLASES_ERROR}>
            {leerErrorDeApi(error).general}
          </p>
        ) : (
          <p className="text-sm text-texto-suave">Verificando tu email…</p>
        )}
      </div>
    </LayoutDeCuenta>
  )
}
