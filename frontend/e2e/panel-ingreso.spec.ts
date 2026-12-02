import { expect, test, type Page } from '@playwright/test'

/**
 * Spec despliegue-publico, "Flujos del corte verificados de punta a punta": ingreso del administrador,
 * menú según el rol y los recursos de demostración (C-04, C-05). Requiere el backend con seed de demo.
 */
const email = process.env.E2E_ADMIN_EMAIL
const contrasena = process.env.E2E_ADMIN_PASSWORD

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
    await page.goto('/ingresar')
    await page.getByLabel('Email').fill(email ?? '')
    await page.getByLabel('Contraseña').fill(contrasena ?? '')
    await page.getByRole('button', { name: 'Ingresar' }).click()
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
  await page.goto('/ingresar')
  await page.getByLabel('Email').fill('nadie@example.com')
  await page.getByLabel('Contraseña').fill('contrasena-incorrecta')
  await page.getByRole('button', { name: 'Ingresar' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page).toHaveURL(/\/ingresar$/)
})
