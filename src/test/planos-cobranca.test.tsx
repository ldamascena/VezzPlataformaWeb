import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { empresas, planos } from '@/api/endpoints'
import type { Assinatura } from '@/api/types'
import { CobrancaDaEmpresa } from '@/features/admin/CobrancaDaEmpresa'
import { OnboardingDaEmpresa } from '@/features/admin/OnboardingDaEmpresa'
import { Planos } from '@/features/admin/Planos'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function tela(ui: React.ReactNode) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={cliente}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>)
}

const pagina = <T,>(itens: T[]) => ({ itens, numero: 1, tamanho: 20, total: itens.length })

describe('planos', () => {
  it('lista os planos com valor e situação', async () => {
    vi.spyOn(planos, 'listar').mockResolvedValue(pagina([
      { planoId: 'p1', nome: 'Básico', valorMensal: 49.9, ativo: true },
      { planoId: 'p2', nome: 'Antigo', valorMensal: 20, ativo: false },
    ]))
    tela(<Planos />)

    expect(await screen.findByText('Básico')).toBeTruthy()
    expect(screen.getByText('Inativo')).toBeTruthy()
    expect(screen.getByText(/R\$\s?49,90/)).toBeTruthy()
  })

  it('cria um plano pelo formulário', async () => {
    vi.spyOn(planos, 'listar').mockResolvedValue(pagina([]))
    const criar = vi.spyOn(planos, 'criar').mockResolvedValue({ planoId: 'p3', nome: 'Pro', valorMensal: 99, ativo: true })
    const usuario = userEvent.setup()
    tela(<Planos />)

    await usuario.click(await screen.findByRole('button', { name: 'Novo plano' }))
    await usuario.type(screen.getByLabelText('Nome'), 'Pro')
    await usuario.type(screen.getByLabelText('Valor mensal (R$)'), '9900')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))

    await waitFor(() => expect(criar).toHaveBeenCalledWith({ nome: 'Pro', valorMensal: 99 }))
  })
})

describe('cobrança da empresa', () => {
  const assinatura: Assinatura = {
    empresaId: 'e1', planoId: 'p1', planoNome: 'Básico', valorMensal: 50, venceEm: '2026-12-20',
    situacao: 'EmAtraso', diasParaVencer: -4,
  }

  it('mostra a situação e o atraso e registra o pagamento depois de confirmar', async () => {
    vi.spyOn(empresas, 'assinatura').mockResolvedValue(assinatura)
    vi.spyOn(empresas, 'pagamentos').mockResolvedValue(pagina([]))
    vi.spyOn(planos, 'ativos').mockResolvedValue({
      itens: [{ planoId: 'p1', nome: 'Básico', valorMensal: 50, ativo: true }], incompleta: false,
    })
    const pagar = vi.spyOn(empresas, 'registrarPagamento').mockResolvedValue({ ...assinatura, situacao: 'EmDia' })
    const usuario = userEvent.setup()
    tela(<CobrancaDaEmpresa empresaId="e1" />)

    expect(await screen.findByText('Em atraso')).toBeTruthy()
    expect(screen.getByText(/4 dias em atraso/)).toBeTruthy()

    await usuario.click(screen.getByRole('button', { name: 'Registrar pagamento' }))
    expect(pagar).not.toHaveBeenCalled()
    await usuario.click(await screen.findByRole('button', { name: 'Confirmar' }))
    await waitFor(() => expect(pagar).toHaveBeenCalledWith('e1'))
  })

  it('sem plano, pede para escolher e não oferece registrar pagamento', async () => {
    vi.spyOn(empresas, 'assinatura').mockResolvedValue({ empresaId: 'e1', situacao: 'SemPlano' })
    vi.spyOn(empresas, 'pagamentos').mockResolvedValue(pagina([]))
    vi.spyOn(planos, 'ativos').mockResolvedValue({ itens: [], incompleta: false })
    tela(<CobrancaDaEmpresa empresaId="e1" />)

    expect(await screen.findByText('Sem plano')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Registrar pagamento' })).toBeNull()
    expect((screen.getByRole('button', { name: 'Salvar' }) as HTMLButtonElement).disabled).toBe(true)
  })
})

describe('primeiros passos', () => {
  it('mostra o progresso e o que falta', async () => {
    vi.spyOn(empresas, 'onboarding').mockResolvedValue({
      empresaId: 'e1', concluidos: 2, total: 3, dadosIndisponiveis: false,
      passos: [
        { chave: 'empresa', titulo: 'Empresa cadastrada', feito: true },
        { chave: 'servicos', titulo: 'Serviços cadastrados', feito: true },
        { chave: 'agendamento', titulo: 'Primeiro agendamento feito', feito: false },
      ],
    })
    tela(<OnboardingDaEmpresa empresaId="e1" />)

    expect(await screen.findByText('2 de 3')).toBeTruthy()
    expect(screen.getAllByLabelText('Feito').length).toBe(2)
    expect(screen.getAllByLabelText('Pendente').length).toBe(1)
  })
})
