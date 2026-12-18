import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Cliente, Segmento } from '@/api/types'
import { FormularioCliente } from '@/features/clientes/FormularioCliente'

const cliente: Cliente = {
  clienteId: 'c1', nome: 'Ana', telefone: '11988887777', veioDoApp: false,
  telefoneVerificado: false, criadoEm: '2026-01-01T00:00:00Z',
}

function abrir(segmento: Segmento, dados: Cliente) {
  const chamadas = vi.fn(async (_url: string, opcoes?: RequestInit) =>
    opcoes?.method === 'PUT' ? new Response(null, { status: 204 }) : new Response(JSON.stringify({ segmentos: [segmento] })),
  )
  vi.stubGlobal('fetch', chamadas)
  const cache = new QueryClient()
  render(
    <QueryClientProvider client={cache}>
      <FormularioCliente cliente={dados} aoSalvar={() => {}} />
    </QueryClientProvider>,
  )
  return { chamadas, carregou: () => waitFor(() => expect(cache.getQueryData(['minha-empresa'])).toBeTruthy()) }
}

afterEach(cleanup)

describe('alergias conforme o ramo', () => {
  it('aparece em um ramo de saúde', async () => {
    abrir('Saude', cliente)
    expect(await screen.findByText('Alergias')).toBeTruthy()
  })

  it('não aparece em uma oficina', async () => {
    const { carregou } = abrir('Automotivo', cliente)
    await carregou()
    expect(screen.queryByText('Alergias')).toBeNull()
  })

  it('aparece se o cliente já tem alergia gravada', () => {
    abrir('Automotivo', { ...cliente, alergias: 'Látex' })
    expect(screen.getByText('Alergias')).toBeTruthy()
  })

  it('escondido, o consentimento continua sendo enviado', async () => {
    const { chamadas, carregou } = abrir('Automotivo', { ...cliente, consentimentoSaudeEm: '2026-01-01T00:00:00Z' })
    await carregou()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(chamadas.mock.calls.some(([, o]) => o?.method === 'PUT')).toBe(true))
    const [, opcoes] = chamadas.mock.calls.find(([, o]) => o?.method === 'PUT')!
    expect(JSON.parse(opcoes!.body as string)).toMatchObject({ consentimentoDadosSaude: true, alergias: null })
  })
})
