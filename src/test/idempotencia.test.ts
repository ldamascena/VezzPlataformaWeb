import { afterEach, describe, expect, it, vi } from 'vitest'
import { agendamentos } from '@/api/endpoints'

afterEach(() => vi.unstubAllGlobals())

describe('Idempotency-Key', () => {
  it('é enviada em POST /agendamentos quando informada', async () => {
    const chamadas: RequestInit[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init: RequestInit) => {
        chamadas.push(init)
        return new Response('{}')
      }),
    )
    const dados = { clienteId: 'c', profissionalId: 'p', servicoId: 's', inicio: '2030-01-01T10:00:00.000Z' }
    await agendamentos.criar(dados, 'chave-1')
    await agendamentos.criar(dados)
    const cabecalhos = chamadas.map((c) => c.headers as Record<string, string>)
    expect(cabecalhos[0]['Idempotency-Key']).toBe('chave-1')
    expect(cabecalhos[1]['Idempotency-Key']).toBeUndefined()
  })

  it('o UUID gerado cabe na regra da API (1–64 caracteres: letras, números, - ou _)', () => {
    expect(crypto.randomUUID()).toMatch(/^[A-Za-z0-9_-]{1,64}$/)
  })
})
