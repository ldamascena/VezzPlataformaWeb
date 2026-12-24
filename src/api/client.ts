import { sessaoStore } from '@/auth/session'

export class ApiError extends Error {
  readonly status: number
  /** Erros de validação por campo, como a API envia (chaves em PascalCase). */
  readonly erros: Record<string, string[]>
  /** Campos extras do ProblemDetails, como `encaixeDisponivel` e `ocupadoInicio` no 409 de horário ocupado. */
  readonly extensoes: Record<string, unknown>

  constructor(
    status: number, mensagem: string, erros: Record<string, string[]> = {}, extensoes: Record<string, unknown> = {},
  ) {
    super(mensagem)
    this.name = 'ApiError'
    this.status = status
    this.erros = erros
    this.extensoes = extensoes
  }
}

export type Query = Record<string, string | number | boolean | null | undefined>

interface Opcoes {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  query?: Query
  /** Login: um 401 aqui é senha errada, não sessão expirada. */
  anonimo?: boolean
  /** Repetir o POST com a mesma chave devolve a primeira resposta em vez de criar de novo. */
  idempotencia?: string
}

export function montarUrl(caminho: string, query?: Query) {
  const parametros = new URLSearchParams()
  for (const [chave, valor] of Object.entries(query ?? {}))
    if (valor !== undefined && valor !== null && valor !== '') parametros.set(chave, String(valor))
  const texto = parametros.toString()
  return `/api/v1${caminho}${texto ? `?${texto}` : ''}`
}

export async function lerErro(resposta: Response): Promise<ApiError> {
  const corpo = (await resposta.json().catch(() => null)) as
    | ({ title?: string; errors?: Record<string, string[]> } & Record<string, unknown>)
    | null

  if (resposta.status === 429) {
    const espera = resposta.headers.get('Retry-After')
    return new ApiError(429, `Muitas tentativas. Aguarde ${espera ? `${espera} segundos` : 'um pouco'}.`)
  }

  const erros = corpo?.errors ?? {}
  const padrao: Record<number, string> = {
    401: 'Sessão inválida. Entre novamente.',
    403: 'Você não tem permissão para isso.',
    404: 'Registro não encontrado.',
    503: 'O serviço está indisponível. Tente novamente.',
  }
  const mensagem = Object.keys(erros).length
    ? Object.values(erros).flat().join(' ')
    : (corpo?.title ?? padrao[resposta.status] ?? 'Não foi possível concluir a operação.')

  const padroes = ['type', 'title', 'status', 'detail', 'instance', 'errors', 'traceId']
  const extensoes = Object.fromEntries(Object.entries(corpo ?? {}).filter(([chave]) => !padroes.includes(chave)))
  return new ApiError(resposta.status, mensagem, erros, extensoes)
}

export async function api<T = void>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
  const { method = 'GET', body, query, anonimo = false, idempotencia } = opcoes
  const sessao = anonimo ? null : sessaoStore.obter()
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (sessao) headers.Authorization = `Bearer ${sessao.token}`
  if (idempotencia) headers['Idempotency-Key'] = idempotencia

  let resposta: Response
  try {
    resposta = await fetch(montarUrl(caminho, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Sem conexão com o servidor.')
  }

  if (!resposta.ok) {
    const erro = await lerErro(resposta)
    if (sessao && resposta.status === 401) sessaoStore.sair('Sua sessão expirou. Entre novamente.')
    else if (sessao && resposta.status === 403 && erro.message === 'Acesso suspenso.')
      sessaoStore.sair(erro.message)
    throw erro
  }

  const texto = await resposta.text()
  return (texto ? JSON.parse(texto) : undefined) as T
}
