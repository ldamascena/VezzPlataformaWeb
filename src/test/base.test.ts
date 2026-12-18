import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError, montarUrl } from '@/api/client'
import { criarSessao, sessaoStore } from '@/auth/session'
import { paraConfiguracao, paraFormulario } from '@/features/configuracoes/configuracao-formulario'
import { inicioDaSemana, noFuso, paraUtc } from '@/lib/datas'
import { nomeDoCampo } from '@/lib/erros-formulario'
import { cnpjValido, cpfValido, normalizarTelefone } from '@/lib/validacao'

const jwt = (claims: object) => `x.${btoa(JSON.stringify(claims))}.y`
const futuro = new Date(Date.now() + 3_600_000).toISOString()
const entrar = () => sessaoStore.entrar(criarSessao(jwt({ sub: '1', role: 'Dono', email: 'a@b.com' }), futuro)!)

const responder = (status: number, corpo: unknown, headers?: Record<string, string>) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(corpo), { status, headers })))

afterEach(() => sessaoStore.sair())

describe('sessão', () => {
  it('lê o perfil do token e recusa a conta de cliente', () => {
    expect(criarSessao(jwt({ sub: '1', role: 'Profissional' }), futuro)?.perfil).toBe('Profissional')
    expect(criarSessao(jwt({ sub: '1', role: 'Cliente' }), futuro)).toBeNull()
    expect(criarSessao('lixo', futuro)).toBeNull()
  })
})

describe('cliente da API', () => {
  it('omite parâmetros vazios', () => {
    expect(montarUrl('/x', { a: 1, b: '', c: undefined })).toBe('/api/v1/x?a=1')
  })

  it('usa o title como mensagem', async () => {
    responder(409, { title: 'Horário ocupado.' })
    await expect(api('/x')).rejects.toThrow('Horário ocupado.')
  })

  it('guarda os erros de validação por campo', async () => {
    responder(400, { errors: { 'Dono.Email': ['E-mail inválido.'] } })
    const erro = await api('/x').catch((e: ApiError) => e)
    expect(erro).toMatchObject({ status: 400, erros: { 'Dono.Email': ['E-mail inválido.'] } })
    expect(nomeDoCampo('Dono.Email')).toBe('dono.email')
  })

  it('informa quanto esperar no limite de requisições', async () => {
    responder(429, {}, { 'Retry-After': '30' })
    await expect(api('/x')).rejects.toThrow('30 segundos')
  })

  it.each([
    [401, 'Não autorizado'],
    [403, 'Acesso suspenso.'],
  ])('encerra a sessão no %s', async (status, title) => {
    entrar()
    responder(status, { title })
    await expect(api('/x')).rejects.toThrow()
    expect(sessaoStore.obter()).toBeNull()
  })

  it('mantém a sessão em um 403 comum e no 401 do login', async () => {
    entrar()
    responder(403, {})
    await expect(api('/x')).rejects.toThrow()
    responder(401, { title: 'Senha incorreta.' })
    await expect(api('/auth/login', { anonimo: true })).rejects.toThrow('Senha incorreta.')
    expect(sessaoStore.obter()).not.toBeNull()
  })
})

describe('documentos e telefone', () => {
  it('valida CPF e CNPJ, inclusive o alfanumérico', () => {
    expect(cpfValido('529.982.247-25')).toBe(true)
    expect(cpfValido('111.111.111-11')).toBe(false)
    expect(cnpjValido('11.222.333/0001-81')).toBe(true)
    expect(cnpjValido('12.ABC.345/01DE-35')).toBe(true)
    expect(cnpjValido('11.222.333/0001-80')).toBe(false)
  })

  it('normaliza o telefone como a API', () => {
    expect(normalizarTelefone('+55 (11) 98888-7777')).toBe('11988887777')
  })
})

describe('datas', () => {
  it('converte entre o fuso do estabelecimento e UTC', () => {
    expect(paraUtc('2026-12-05', '09:00', 'America/Sao_Paulo').toISOString()).toBe('2026-12-05T12:00:00.000Z')
    expect(paraUtc('2026-12-05', '09:00', 'America/Manaus').toISOString()).toBe('2026-12-05T13:00:00.000Z')
    expect(noFuso('2026-12-06T01:00:00Z', 'America/Sao_Paulo')).toEqual({ dia: '2026-12-05', hora: '22:00' })
  })

  it('começa a semana na segunda', () => {
    expect(inicioDaSemana('2026-12-06')).toBe('2026-11-30')
    expect(inicioDaSemana('2026-11-30')).toBe('2026-11-30')
  })
})

describe('configurações', () => {
  it('ida e volta preserva as regras', () => {
    const original = {
      emiteNotaFiscal: false,
      aceitaAgendamentoOnline: true,
      sinal: { ativo: true, tipo: 'Percentual' as const, valor: 20.5 },
      agendamento: {
        antecedenciaMinimaHoras: 2,
        antecedenciaMaximaDias: null,
        permiteEncaixe: false,
        limitePendentesAviso: 10,
        fusoHorario: 'America/Sao_Paulo',
      },
      cancelamento: { prazoHoras: 0, retemSinal: true },
      horarios: [
        { diaSemana: 'Monday' as const, abre: '09:00:00', fecha: '18:00:00', intervaloInicio: null, intervaloFim: null },
      ],
    }
    expect(paraConfiguracao(paraFormulario(original))).toEqual({
      ...original,
      horarios: [{ ...original.horarios[0], abre: '09:00', fecha: '18:00' }],
    })
  })
})
