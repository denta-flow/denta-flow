import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'

/**
 * Las variables públicas de Vite arrancan cada test con valores fijos, así la suite no depende del `frontend/.env` de
 * cada máquina (con `VITE_API_BASE_URL` definida, los pedidos salían con `http://localhost:8080` adelante). Los tests
 * que necesitan otro valor lo cambian con `vi.stubEnv`; `vi.unstubAllEnvs()` vuelve al valor de acá en el test siguiente.
 */
beforeEach(() => {
  vi.stubEnv('VITE_API_BASE_URL', '')
  vi.stubEnv('VITE_WHATSAPP_CONSULTORIO', '')
  vi.stubEnv('VITE_HORARIO_ATENCION', '')
})

afterEach(() => {
  cleanup()
  // C-25: el tema vive en <html> y en localStorage, fuera del árbol que limpia `cleanup`.
  document.documentElement.classList.remove('dark')
  localStorage.clear()
})
