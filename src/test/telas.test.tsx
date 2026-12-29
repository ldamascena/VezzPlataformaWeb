import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, configure, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { sessaoStore } from '@/auth/session'

// As telas são carregadas sob demanda: a primeira importação demora mais.
configure({ asyncUtilTimeout: 10_000 })

const jwt = (role: string) => `x.${btoa(JSON.stringify({ sub: '1', role, email: 'ana@empresa.com' }))}.y`
const futuro = new Date(Date.now() + 3_600_000).toISOString()

/** API simulada: responde pelo caminho, sem a query. */
function simular(perfil: string, extras: Record<string, unknown> = {}) {
  const respostas: Record<string, unknown> = {
    '/api/v1/auth/login': { token: jwt(perfil), expiraEm: futuro },
    '/api/v1/empresas': { itens: [], numero: 1, tamanho: 20, total: 0 },
    '/api/v1/minha-empresa/configuracoes': {
      emiteNotaFiscal: false,
      aceitaAgendamentoOnline: true,
      sinal: { ativo: false },
      agendamento: { permiteEncaixe: false, fusoHorario: 'America/Sao_Paulo' },
      cancelamento: { retemSinal: false },
      horarios: [],
    },
    '/api/v1/minha-empresa/profissionais': [{ profissionalId: '1', nome: 'Ana', ativo: true }],
    '/api/v1/minha-empresa/agendamentos': { itens: [], numero: 1, tamanho: 100, total: 0 },
    '/api/v1/minha-empresa/clientes': { itens: [], numero: 1, tamanho: 100, total: 0 },
    '/api/v1/minha-empresa/servicos': {
      itens: [
        { servicoId: 's1', nome: 'Corte', segmento: 'Barbearia', preco: 40, duracaoMinutos: 30, ativo: true },
      ],
      numero: 1,
      tamanho: 20,
      total: 1,
    },
    ...extras,
  }
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => new Response(JSON.stringify(respostas[url.split('?')[0]] ?? {}))),
  )
}

function abrir(caminho: string) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[caminho]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

async function entrar(usuario: ReturnType<typeof abrir>) {
  await usuario.type(screen.getByLabelText('E-mail'), 'ana@empresa.com')
  await usuario.type(screen.getByLabelText('Senha'), 'senha-de-teste')
  await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
}

afterEach(() => {
  cleanup()
  sessaoStore.sair()
})

describe('navegação por perfil', { timeout: 30_000 }, () => {
  it('sem sessão, vai para o login', () => {
    simular('Dono')
    abrir('/agenda')
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeTruthy()
  })

  it('o administrador cai no painel e chega à lista de empresas pelo menu', async () => {
    simular('AdminPlataforma', {
      '/api/v1/empresas/resumo': {
        totalEmpresas: 0, ativas: 0, suspensas: 0, visiveisNoApp: 0, novasEm7Dias: 0, novasEm30Dias: 0,
        agendamentos7Dias: 0, agendamentos30Dias: 0, pedidos7Dias: 0, pedidos30Dias: 0, semUso: [], empresasSemDados: 0,
        emAtraso: 0, vencemEm7Dias: 0, semPlano: 0, receitaMensalPrevista: 0, empresasEmAtraso: [],
      },
    })
    const usuario = abrir('/entrar')
    await entrar(usuario)
    expect(await screen.findByLabelText('Empresas ativas: 0')).toBeTruthy()

    await usuario.click(screen.getByRole('link', { name: 'Empresas' }))
    expect(await screen.findByText('Nenhuma empresa cadastrada.')).toBeTruthy()
  })

  it('o dono cai na agenda e pode criar serviços', async () => {
    simular('Dono')
    const usuario = abrir('/entrar')
    await entrar(usuario)
    expect(await screen.findByRole('heading', { name: 'Agenda' })).toBeTruthy()
    await usuario.click(screen.getByRole('link', { name: 'Serviços' }))
    expect(await screen.findByText('Corte')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Novo serviço' })).toBeTruthy()
  })

  it('o profissional não vê as ações do dono', async () => {
    simular('Profissional')
    const usuario = abrir('/entrar')
    await entrar(usuario)
    await usuario.click(await screen.findByRole('link', { name: 'Serviços' }))
    expect(await screen.findByText('Corte')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Novo serviço' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Excluir' })).toBeNull()
  })
  it('o dono escolhe o profissional ao criar um agendamento', async () => {
    simular('Dono')
    const usuario = abrir('/entrar')
    await entrar(usuario)
    await usuario.click(await screen.findByRole('button', { name: 'Novo agendamento' }))
    const janela = within(await screen.findByRole('dialog'))
    expect(await janela.findByLabelText('Profissional')).toBeTruthy()
  })

  it('o profissional agenda só para si: não vê a escolha de profissional', async () => {
    simular('Profissional')
    const usuario = abrir('/entrar')
    await entrar(usuario)
    await usuario.click(await screen.findByRole('button', { name: 'Novo agendamento' }))
    const janela = within(await screen.findByRole('dialog'))
    expect(await janela.findByLabelText('Serviço')).toBeTruthy()
    expect(janela.queryByLabelText('Profissional')).toBeNull()
  })
  it('a agenda mostra o nome que vem na resposta, sem buscar cada cliente', async () => {
    simular('Dono', {
      '/api/v1/minha-empresa/agendamentos': {
        itens: [
          {
            agendamentoId: 'a1', clienteId: 'c1', profissionalId: '1', servicoId: 's1', servicoNome: 'Corte',
            preco: 40, inicio: new Date().toISOString(), fim: new Date(Date.now() + 1_800_000).toISOString(),
            status: 'Marcado', clienteNome: 'Marina Souza',
          },
        ],
        numero: 1, tamanho: 100, total: 1,
      },
    })
    const usuario = abrir('/entrar')
    await entrar(usuario)
    expect(await screen.findByText('Marina Souza')).toBeTruthy()
    const buscas = vi.mocked(fetch).mock.calls.filter(([url]) => String(url).includes('/clientes/c1'))
    expect(buscas).toHaveLength(0)
  })
})
