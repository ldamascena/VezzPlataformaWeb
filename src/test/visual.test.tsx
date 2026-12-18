import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { Campo } from '@/components/comum'
import { SeletorTema } from '@/components/SeletorTema'
import { temaStore } from '@/lib/tema'

afterEach(() => {
  cleanup()
  temaStore.definir('sistema')
})

describe('campo de formulário', () => {
  it('marca o controle com erro e o liga à mensagem', () => {
    render(<Campo rotulo="Nome" erro="Obrigatório."><input /></Campo>)
    const controle = screen.getByRole('textbox')
    expect(controle.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById(controle.getAttribute('aria-describedby')!)?.textContent).toBe('Obrigatório.')
  })

  it('sem erro, não marca nada', () => {
    render(<Campo rotulo="Nome"><input /></Campo>)
    expect(screen.getByRole('textbox').hasAttribute('aria-invalid')).toBe(false)
  })
})

describe('tema', () => {
  it('alterna entre sistema, claro e escuro e guarda a escolha', async () => {
    const usuario = userEvent.setup()
    render(<SeletorTema />)
    const botao = screen.getByRole('button')

    await usuario.click(botao)
    expect(botao.textContent).toContain('Claro')
    expect(document.documentElement.classList.contains('dark')).toBe(false)

    await usuario.click(botao)
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem('vezz.tema:v1')).toBe('escuro')

    await usuario.click(botao)
    expect(botao.textContent).toContain('Sistema')
  })
})
