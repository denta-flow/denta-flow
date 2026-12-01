import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Isotipo, Logo } from './Isotipo'

describe('identidad de DentaFlow (C-25, spec identidad-visual "Isotipo propio de DentaFlow")', () => {
  it('el logo se lee "DentaFlow" y el isotipo es decorativo', () => {
    const { container } = render(<Logo />)

    expect(screen.getByText('DentaFlow')).toBeInTheDocument()
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('focusable', 'false')
  })

  it('el isotipo usa el verde petróleo y el turquesa de la marca', () => {
    const { container } = render(<Isotipo />)

    const colores = Array.from(container.querySelectorAll('[fill],[stroke]')).flatMap((nodo) => [
      nodo.getAttribute('fill'),
      nodo.getAttribute('stroke'),
    ])
    expect(colores).toContain('#0F766E')
    expect(colores).toContain('#0D9488')
  })
})
