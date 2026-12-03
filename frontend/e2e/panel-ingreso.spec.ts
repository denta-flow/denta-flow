import { expect, test, type Page } from '@playwright/test'

/**
 * Spec despliegue-publico, "Flujos del corte verificados de punta a punta": ingreso del administrador,
 * menú según el rol y los recursos de demostración (C-04, C-05). Requiere el backend con seed de demo.
 */
const email = process.env.E2E_ADMIN_EMAIL
const contrasena = process.env.E2E_ADMIN_PASSWORD

/**
 * Campos de /ingresar por su etiqueta exacta (C-29): sin `exact`, getByLabel busca por subcadena y también encuentra
 * el checkbox "Recordar mi email" y el botón "Mostrar contraseña", y Playwright falla por strict mode.
 */
async function ingresar(page: Page, emailDelUsuario: string, contrasenaDelUsuario: string) {
  await page.goto('/ingresar')
  await page.getByLabel('Email', { exact: true }).fill(emailDelUsuario)
  await page.getByLabel('Contraseña', { exact: true }).fill(contrasenaDelUsuario)
  await page.getByRole('button', { name: 'Ingresar', exact: true }).click()
}

/**
 * Menú del panel (C-25): en escritorio la barra lateral siempre está a la vista; en el celular (proyecto `movil`) está
 * colapsado detrás del botón "Menú" (`aria-expanded` / `aria-controls`). Lo abre si hace falta y devuelve la navegación.
 */
async function menuDelPanel(page: Page) {
  const menu = page.getByRole('navigation', { name: 'Secciones del panel' })
  const botonMenu = page.getByRole('button', { name: 'Menú' })
  if (await botonMenu.isVisible()) {
    if ((await botonMenu.getAttribute('aria-expanded')) !== 'true') {
      await botonMenu.click()
    }
    await expect(botonMenu).toHaveAttribute('aria-expanded', 'true')
  }
  await expect(menu).toBeVisible()
  return menu
}

test.describe('Panel del administrador', () => {
  test.skip(email === undefined || contrasena === undefined, 'Definí E2E_ADMIN_EMAIL y E2E_ADMIN_PASSWORD')

  test.beforeEach(async ({ page }) => {
    await ingresar(page, email ?? '', contrasena ?? '')
    await expect(page).toHaveURL(/\/panel$/)
  })

  test('ingresa y ve el menú completo del administrador', async ({ page }) => {
    const menu = await menuDelPanel(page)
    await expect(menu.getByRole('link', { name: 'Recursos' })).toBeVisible()
    await expect(menu.getByRole('link', { name: 'Usuarios' })).toBeVisible()
  })

  test('ve los profesionales de demostración', async ({ page }) => {
    const menu = await menuDelPanel(page)
    await menu.getByRole('link', { name: 'Recursos' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Recursos' })).toBeVisible()
    await expect(page.getByText('Laura', { exact: false }).first()).toBeVisible()
  })

  test('una ruta profunda carga la app al recargar', async ({ page }) => {
    await page.goto('/panel/recursos')
    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: 'Recursos' })).toBeVisible()
  })
})

test('credenciales inválidas muestran un error sin entrar al panel', async ({ page }) => {
  await ingresar(page, 'nadie@example.com', 'contrasena-incorrecta')
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page).toHaveURL(/\/ingresar$/)
})
