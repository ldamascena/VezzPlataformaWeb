import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NovaEmpresa } from '@/features/admin/NovaEmpresa'

const SE = { logradouro: 'Praça da Sé', bairro: 'Sé', localidade: 'São Paulo', uf: 'SP' }

function abrir(responder: (url: string) => Promise<Response>) {
  const fetch = vi.fn((url: string, _opcoes?: RequestInit) => responder(url))
  vi.stubGlobal('fetch', fetch)
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <NovaEmpresa />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return { fetch, usuario: userEvent.setup() }
}

const valor = (rotulo: string) => (screen.getByLabelText(rotulo) as HTMLInputElement).value
const json = (corpo: unknown) => async () => new Response(JSON.stringify(corpo))

afterEach(cleanup)

describe('busca de CEP', { timeout: 30_000 }, () => {
  it('preenche o endereço, sem mandar o token, e leva ao número', async () => {
    const { fetch, usuario } = abrir(json(SE))
    await usuario.type(screen.getByLabelText('CEP'), '01001000')
    await waitFor(() => expect(valor('Logradouro')).toBe('Praça da Sé'))
    expect([valor('Bairro'), valor('Cidade'), valor('UF')]).toEqual(['Sé', 'São Paulo', 'SP'])
    expect(document.activeElement).toBe(screen.getByLabelText('Número'))
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch.mock.calls[0][0]).toBe('https://viacep.com.br/ws/01001000/json/')
    expect(fetch.mock.calls[0][1]).not.toHaveProperty('headers')
  })

  it('CEP inexistente avisa e mantém o que foi digitado', async () => {
    const { usuario } = abrir(json({ erro: 'true' }))
    await usuario.type(screen.getByLabelText('Cidade'), 'Minha cidade')
    await usuario.type(screen.getByLabelText('CEP'), '99999999')
    expect(await screen.findByText(/CEP não encontrado/)).toBeTruthy()
    expect(valor('Cidade')).toBe('Minha cidade')
  })

  it('serviço fora do ar não impede o cadastro à mão', async () => {
    const { usuario } = abrir(async () => {
      throw new TypeError('sem rede')
    })
    await usuario.type(screen.getByLabelText('CEP'), '01001000')
    expect(await screen.findByText(/Não foi possível consultar o CEP/)).toBeTruthy()
  })

  it('CEP geral apaga a rua do CEP anterior, mas não o que foi digitado', async () => {
    const { usuario } = abrir(async (url) =>
      new Response(JSON.stringify(url.includes('01001000') ? SE : { logradouro: '', bairro: '', localidade: 'Itu', uf: 'SP' })),
    )
    const cep = screen.getByLabelText('CEP')
    await usuario.type(cep, '01001000')
    await waitFor(() => expect(valor('Bairro')).toBe('Sé'))
    await usuario.clear(screen.getByLabelText('Bairro'))
    await usuario.type(screen.getByLabelText('Bairro'), 'Centro')
    await usuario.clear(cep)
    await usuario.type(cep, '13300000')
    await waitFor(() => expect(valor('Cidade')).toBe('Itu'))
    expect([valor('Logradouro'), valor('Bairro')]).toEqual(['', 'Centro'])
  })
})
