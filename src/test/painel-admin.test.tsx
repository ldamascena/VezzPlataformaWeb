import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { empresas } from '@/api/endpoints'
import { Painel } from '@/features/admin/Painel'
import { SaudeDaEmpresa } from '@/features/admin/SaudeDaEmpresa'
import { tempoRelativo } from '@/lib/datas'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const resumo = {
  totalEmpresas: 6, ativas: 5, suspensas: 1, visiveisNoApp: 4, novasEm7Dias: 2, novasEm30Dias: 6,
  agendamentos7Dias: 12, agendamentos30Dias: 40, pedidos7Dias: 3, pedidos30Dias: 9,
  semUso: [{ empresaId: 'e1', nomeFantasia: 'Barbearia Parada' }], empresasSemDados: 0,
  emAtraso: 1, vencemEm7Dias: 2, semPlano: 3, receitaMensalPrevista: 450,
  empresasEmAtraso: [{ empresaId: 'e2', nomeFantasia: 'Studio Atrasado', venceEm: '2026-12-01', diasEmAtraso: 23 }],
}

function tela(ui: React.ReactNode) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={cliente}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>,
  )
}

describe('painel do admin', () => {
  it('mostra os números e as empresas sem uso com link', async () => {
    vi.spyOn(empresas, 'resumo').mockResolvedValue(resumo)
    tela(<Painel />)

    expect(await screen.findByLabelText('Empresas ativas: 5')).toBeTruthy()
    expect(screen.getByLabelText('Suspensas: 1')).toBeTruthy()
    expect(screen.getByLabelText('Agendamentos em 7 dias: 12')).toBeTruthy()
    const link = screen.getByRole('link', { name: 'Barbearia Parada' })
    expect(link.getAttribute('href')).toBe('/admin/empresas/e1')
  })

  it('avisa quando todas têm movimento e quando algum banco não respondeu', async () => {
    vi.spyOn(empresas, 'resumo').mockResolvedValue({ ...resumo, semUso: [], empresasSemDados: 2 })
    tela(<Painel />)

    expect(await screen.findByText(/Todas as empresas ativas tiveram movimento/)).toBeTruthy()
    expect(screen.getByText(/2 empresas não responderam/)).toBeTruthy()
  })

  it('mostra o erro da API', async () => {
    vi.spyOn(empresas, 'resumo').mockRejectedValue(new Error('Falha ao carregar.'))
    tela(<Painel />)
    expect(await screen.findByText('Falha ao carregar.')).toBeTruthy()
  })
})

describe('saúde da empresa', () => {
  const saude = {
    empresaId: 'e1', status: 'Ativa' as const, visivelNoApp: true, ultimoAcessoDonoEm: null,
    profissionaisAtivos: 2, clientes: 10, servicos: 4, agendamentosNoMes: 7, pedidosPendentes: 1,
    dadosIndisponiveis: false,
  }

  it('mostra os dados e o selo do app', async () => {
    vi.spyOn(empresas, 'saude').mockResolvedValue(saude)
    tela(<SaudeDaEmpresa empresaId="e1" />)

    expect(await screen.findByText('Aparece no app')).toBeTruthy()
    expect(screen.getByText('Ainda não entrou')).toBeTruthy()
    expect(screen.getByText('10')).toBeTruthy()
  })

  it('avisa quando o banco da empresa não respondeu e deixa traço nos números', async () => {
    vi.spyOn(empresas, 'saude').mockResolvedValue({
      ...saude, clientes: null, servicos: null, agendamentosNoMes: null, pedidosPendentes: null,
      dadosIndisponiveis: true,
    })
    tela(<SaudeDaEmpresa empresaId="e1" />)

    expect(await screen.findByText(/não responderam agora/)).toBeTruthy()
    expect(screen.getAllByText('—').length).toBe(4)
  })

  it('formata o último acesso em português', () => {
    const agora = Date.parse('2026-12-24T12:00:00Z')
    expect(tempoRelativo('2026-12-24T11:55:00Z', agora)).toBe('há 5 minutos')
    expect(tempoRelativo('2026-12-24T09:00:00Z', agora)).toBe('há 3 horas')
    expect(tempoRelativo('2026-12-21T12:00:00Z', agora)).toBe('há 3 dias')
    expect(tempoRelativo(undefined, agora)).toBe('Ainda não entrou')
  })
})

describe('painel: cobrança', () => {
  it('mostra os números de cobrança e quem está em atraso', async () => {
    vi.spyOn(empresas, 'resumo').mockResolvedValue(resumo)
    tela(<Painel />)

    expect(await screen.findByLabelText('Em atraso: 1')).toBeTruthy()
    expect(screen.getByLabelText('Sem plano: 3')).toBeTruthy()
    expect(screen.getByLabelText(/Receita mensal prevista: R\$\s?450,00/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Studio Atrasado' }).getAttribute('href')).toBe('/admin/empresas/e2')
    expect(screen.getByText('23 dias')).toBeTruthy()
  })
})
