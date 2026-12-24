import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, configure, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { ApiError } from '@/api/client'
import { agendamentos } from '@/api/endpoints'
import { sessaoStore } from '@/auth/session'

configure({ asyncUtilTimeout: 10_000 })

const jwt = (role: string) => `x.${btoa(JSON.stringify({ sub: '1', role, email: 'ana@empresa.com' }))}.y`
const futuro = new Date(Date.now() + 3_600_000).toISOString()
const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } })

const ocupado = {
  title: 'O profissional já tem esse horário ocupado.',
  status: 409,
  ocupadoInicio: '2099-01-01T13:00:00Z',
  ocupadoFim: '2099-01-01T13:30:00Z',
}

/** API simulada que distingue o método: o POST do agendamento responde o que o teste pedir. */
function simular(perfil: string, respostaDoAgendamento: Response, extras: Record<string, Response> = {}) {
  const respostas: Record<string, () => Response> = {
    'POST /api/v1/auth/login': () => json({ token: jwt(perfil), expiraEm: futuro }),
    'GET /api/v1/minha-empresa/configuracoes': () =>
      json({
        emiteNotaFiscal: false, aceitaAgendamentoOnline: true, sinal: { ativo: false },
        agendamento: { permiteEncaixe: true, fusoHorario: 'America/Sao_Paulo' },
        cancelamento: { retemSinal: false }, horarios: [],
      }),
    'GET /api/v1/minha-empresa/profissionais': () => json([{ profissionalId: 'p1', nome: 'Ana', ativo: true }]),
    'GET /api/v1/minha-empresa/agendamentos': () => json({ itens: [], numero: 1, tamanho: 100, total: 0 }),
    'GET /api/v1/minha-empresa/clientes': () =>
      json({ itens: [{ clienteId: 'c1', nome: 'Bia', telefone: '11999999999' }], numero: 1, tamanho: 100, total: 1 }),
    'GET /api/v1/minha-empresa/servicos': () =>
      json({
        itens: [{ servicoId: 's1', nome: 'Corte', segmento: 'Barbearia', preco: 40, duracaoMinutos: 30, ativo: true }],
        numero: 1, tamanho: 100, total: 1,
      }),
    'POST /api/v1/minha-empresa/agendamentos': () => respostaDoAgendamento.clone(),
    'POST /api/v1/minha-empresa/encaixes': () => json({ encaixeId: 'e1' }, 201),
    ...Object.fromEntries(Object.entries(extras).map(([chave, resposta]) => [chave, () => resposta.clone()])),
  }
  const chamadas = vi.fn(async (url: string, opcoes?: RequestInit) => {
    const resposta = respostas[`${opcoes?.method ?? 'GET'} ${url.split('?')[0]}`]
    return resposta ? resposta() : json({})
  })
  vi.stubGlobal('fetch', chamadas)
  return chamadas
}

const chamou = (chamadas: ReturnType<typeof simular>, metodo: string, caminho: string) =>
  chamadas.mock.calls.filter(([url, o]) => (o?.method ?? 'GET') === metodo && String(url).split('?')[0] === caminho)

async function abrirNovoAgendamento() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/entrar']}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  const usuario = userEvent.setup()
  await usuario.type(screen.getByLabelText('E-mail'), 'ana@empresa.com')
  await usuario.type(screen.getByLabelText('Senha'), 'senha-de-teste')
  await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
  return usuario
}

async function preencherEAgendar(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.click(await screen.findByRole('button', { name: 'Novo agendamento' }))
  const janela = within(await screen.findByRole('dialog'))
  await usuario.selectOptions(await janela.findByLabelText('Cliente'), 'c1')
  await usuario.selectOptions(janela.getByLabelText('Serviço'), 's1')
  await usuario.selectOptions(janela.getByLabelText('Profissional'), 'p1')
  fireEvent.change(janela.getByLabelText('Data'), { target: { value: '2099-01-01' } })
  fireEvent.change(janela.getByLabelText('Hora'), { target: { value: '10:00' } })
  await usuario.click(janela.getByRole('button', { name: 'Agendar' }))
}

afterEach(() => {
  cleanup()
  sessaoStore.sair()
  vi.unstubAllGlobals()
})

describe('ApiError', () => {
  it('guarda os campos extras do 409 de horário ocupado', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json({ ...ocupado, encaixeDisponivel: true, encaixeEmEspera: false }, 409)))

    const erro = await agendamentos
      .criar({ clienteId: 'c', profissionalId: 'p', servicoId: 's', inicio: '2099-01-01T13:00:00Z' })
      .catch((e: unknown) => e)

    expect(erro).toBeInstanceOf(ApiError)
    const api = erro as ApiError
    expect(api.status).toBe(409)
    expect(api.message).toBe(ocupado.title)
    expect(api.extensoes).toEqual({
      ocupadoInicio: ocupado.ocupadoInicio, ocupadoFim: ocupado.ocupadoFim,
      encaixeDisponivel: true, encaixeEmEspera: false,
    })
  })
})

describe('encaixe no novo agendamento', { timeout: 40_000 }, () => {
  it('com encaixe disponível, avisa e o salão aceita entrar na lista de espera', async () => {
    const chamadas = simular('Dono', json({ ...ocupado, encaixeDisponivel: true, encaixeEmEspera: false }, 409))
    const usuario = await abrirNovoAgendamento()
    await preencherEAgendar(usuario)

    const aviso = within(await screen.findByRole('dialog'))
    expect(await aviso.findByText(/Ana já tem agendamento das 10:00 às 10:30/)).toBeTruthy()
    await usuario.click(aviso.getByRole('button', { name: 'Aceitar encaixe' }))

    await vi.waitFor(() => expect(chamou(chamadas, 'POST', '/api/v1/minha-empresa/encaixes')).toHaveLength(1))
    const corpo = JSON.parse(String(chamou(chamadas, 'POST', '/api/v1/minha-empresa/encaixes')[0][1]?.body))
    expect(corpo).toMatchObject({ clienteId: 'c1', profissionalId: 'p1', servicoId: 's1' })
    expect(corpo.inicioDesejado).toBe('2099-01-01T13:00:00.000Z')
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('recusar volta ao formulário sem criar o encaixe', async () => {
    const chamadas = simular('Dono', json({ ...ocupado, encaixeDisponivel: true, encaixeEmEspera: false }, 409))
    const usuario = await abrirNovoAgendamento()
    await preencherEAgendar(usuario)

    const aviso = within(await screen.findByRole('dialog'))
    await usuario.click(await aviso.findByRole('button', { name: 'Recusar' }))

    expect(await within(await screen.findByRole('dialog')).findByRole('button', { name: 'Agendar' })).toBeTruthy()
    expect(chamou(chamadas, 'POST', '/api/v1/minha-empresa/encaixes')).toHaveLength(0)
  })

  it('com encaixe já em espera, avisa que não há horário disponível e não oferece encaixe', async () => {
    simular('Dono', json({ ...ocupado, encaixeDisponivel: false, encaixeEmEspera: true }, 409))
    const usuario = await abrirNovoAgendamento()
    await preencherEAgendar(usuario)

    const janela = within(await screen.findByRole('dialog'))
    expect(await janela.findByText(/Sem horário disponível/)).toBeTruthy()
    expect(janela.queryByRole('button', { name: 'Aceitar encaixe' })).toBeNull()
  })

  it('sem encaixe, o 409 continua sendo só a mensagem de horário ocupado', async () => {
    simular('Dono', json({ ...ocupado, encaixeDisponivel: false, encaixeEmEspera: false }, 409))
    const usuario = await abrirNovoAgendamento()
    await preencherEAgendar(usuario)

    const janela = within(await screen.findByRole('dialog'))
    expect(await janela.findByText(ocupado.title)).toBeTruthy()
    expect(janela.queryByRole('button', { name: 'Aceitar encaixe' })).toBeNull()
  })
})

describe('lista de espera', { timeout: 40_000 }, () => {
  const encaixe = (id: string, nome: string, cabeAgora: boolean) => ({
    encaixeId: id, clienteId: 'c1', servicoId: 's1', servicoNome: 'Corte', preco: 40, duracaoMinutos: 30,
    profissionalId: 'p1', inicioDesejado: '2099-01-01T13:00:00Z', status: 'Aguardando',
    criadoEm: '2026-12-23T12:00:00Z', clienteNome: nome, cabeAgora,
  })

  it('só deixa promover quando o horário está livre, e promove', async () => {
    const chamadas = simular('Dono', json({}), {
      'GET /api/v1/minha-empresa/encaixes': json({
        itens: [encaixe('e1', 'Bia', true), encaixe('e2', 'Caio', false)], numero: 1, tamanho: 20, total: 2,
      }),
      'POST /api/v1/minha-empresa/encaixes/e1/promover': json({ agendamentoId: 'a1' }),
    })
    const usuario = await abrirNovoAgendamento()
    await usuario.click(await screen.findByRole('link', { name: 'Lista de espera' }))

    const linhaBia = (await screen.findByText('Bia')).closest('tr')!
    const linhaCaio = screen.getByText('Caio').closest('tr')!
    expect(within(linhaBia).getByText('Horário livre')).toBeTruthy()
    expect(within(linhaCaio).getByText('Horário ocupado')).toBeTruthy()
    expect((within(linhaCaio).getByRole('button', { name: 'Promover' }) as HTMLButtonElement).disabled).toBe(true)

    await usuario.click(within(linhaBia).getByRole('button', { name: 'Promover' }))
    await vi.waitFor(() =>
      expect(chamou(chamadas, 'POST', '/api/v1/minha-empresa/encaixes/e1/promover')).toHaveLength(1))
  })

  it('cancela depois de confirmar', async () => {
    const chamadas = simular('Dono', json({}), {
      'GET /api/v1/minha-empresa/encaixes': json({ itens: [encaixe('e1', 'Bia', false)], numero: 1, tamanho: 20, total: 1 }),
      'POST /api/v1/minha-empresa/encaixes/e1/cancelar': new Response(null, { status: 204 }),
    })
    const usuario = await abrirNovoAgendamento()
    await usuario.click(await screen.findByRole('link', { name: 'Lista de espera' }))

    const linha = (await screen.findByText('Bia')).closest('tr')!
    await usuario.click(within(linha).getByRole('button', { name: 'Cancelar' }))
    await usuario.click(await screen.findByRole('button', { name: 'Confirmar' }))

    await vi.waitFor(() =>
      expect(chamou(chamadas, 'POST', '/api/v1/minha-empresa/encaixes/e1/cancelar')).toHaveLength(1))
  })

  it('mostra a lista vazia', async () => {
    simular('Dono', json({}), {
      'GET /api/v1/minha-empresa/encaixes': json({ itens: [], numero: 1, tamanho: 20, total: 0 }),
    })
    const usuario = await abrirNovoAgendamento()
    await usuario.click(await screen.findByRole('link', { name: 'Lista de espera' }))

    expect(await screen.findByText('Ninguém na lista de espera.')).toBeTruthy()
  })
})
