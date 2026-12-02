import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import faviconSvg from '../../../public/favicon.svg?raw'
import { CINTAS_DEL_ISOTIPO } from './isotipo'
import { IsotipoDentaFlow, LogoDentaFlow, NombreDentaFlow } from './LogoDentaFlow'

describe('isotipo oficial de DentaFlow (C-25, spec identidad-visual "Isotipo propio de DentaFlow")', () => {
  it('el logo se lee "DentaFlow" y el isotipo es decorativo', () => {
    const { container } = render(<LogoDentaFlow />)

    expect(screen.getByText('DentaFlow')).toBeInTheDocument()
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('focusable', 'false')
  })

  it('dibuja el molar de cintas con el degradé turquesa sobre azul medianoche', () => {
    const { container } = render(<IsotipoDentaFlow />)

    const paradas = Array.from(container.querySelectorAll('stop')).map((parada) => parada.getAttribute('stop-color'))
    expect(paradas).toEqual(['#0D9488', '#2DD4BF', '#34D399'])
    expect(container.querySelector('rect')).toHaveAttribute('fill', '#0B132B')
    expect(container.querySelectorAll('path')).toHaveLength(CINTAS_DEL_ISOTIPO.length)
  })

  it('dos isotipos en la misma pantalla no comparten el id del degradé', () => {
    const { container } = render(
      <>
        <IsotipoDentaFlow />
        <IsotipoDentaFlow sinFondo />
      </>,
    )

    const ids = Array.from(container.querySelectorAll('linearGradient')).map((degradado) => degradado.id)
    expect(new Set(ids).size).toBe(2)
    expect(container.querySelectorAll('rect')).toHaveLength(1)
  })

  it('el favicon usa exactamente las mismas cintas y colores', () => {
    CINTAS_DEL_ISOTIPO.forEach((cinta) => expect(faviconSvg).toContain(`d="${cinta}"`))
    expect(faviconSvg).toContain('fill="#0B132B"')
    expect(faviconSvg).toContain('stop-color="#2DD4BF"')
  })

  it('el nombre bicolor se lee una sola vez como "DentaFlow" y usa la tipografía de marca', () => {
    render(
      <h1>
        <NombreDentaFlow />
      </h1>,
    )

    const titulo = screen.getByRole('heading', { level: 1, name: 'DentaFlow' })
    expect(titulo.querySelector('.font-marca')).not.toBeNull()
    expect(titulo.querySelector('[aria-hidden="true"] .marca-flow')).toHaveTextContent('Flow')
  })
})
