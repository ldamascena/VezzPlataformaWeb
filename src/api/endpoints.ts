import { api, type Query } from './client'
import type * as T from './types'

const id = encodeURIComponent

/** Junta as páginas de uma listagem, para caixas de seleção e para a agenda. */
async function todas<Item>(caminho: string, query: Query = {}, maximoPaginas = 5) {
  const itens: Item[] = []
  for (let pagina = 1; pagina <= maximoPaginas; pagina++) {
    const resposta = await api<T.Pagina<Item>>(caminho, { query: { ...query, pagina, tamanho: 100 } })
    itens.push(...resposta.itens)
    if (itens.length >= resposta.total || resposta.itens.length === 0)
      return { itens, incompleta: false }
  }
  return { itens, incompleta: true }
}

export const auth = {
  login: (email: string, senha: string) =>
    api<T.Token>('/auth/login', { method: 'POST', body: { email, senha }, anonimo: true }),
}

export const empresas = {
  listar: (pagina: number) => api<T.Pagina<T.Empresa>>('/empresas', { query: { pagina, tamanho: 20 } }),
  obter: (empresaId: string) => api<T.Empresa>(`/empresas/${id(empresaId)}`),
  criar: (dados: T.CriarEmpresa) =>
    api<{ empresa: T.Empresa; dono: T.Usuario }>('/empresas', { method: 'POST', body: dados }),
  alterarStatus: (empresaId: string, acao: 'suspender' | 'reativar') =>
    api(`/empresas/${id(empresaId)}/${acao}`, { method: 'POST' }),
}

export const minhaEmpresa = {
  obter: () => api<T.Empresa>('/minha-empresa'),
  configuracao: () => api<T.Configuracao>('/minha-empresa/configuracoes'),
  salvarConfiguracao: (dados: T.Configuracao) =>
    api('/minha-empresa/configuracoes', { method: 'PUT', body: dados }),
}

export const profissionais = {
  listar: () => api<T.Profissional[]>('/minha-empresa/profissionais', { query: { incluirInativos: true } }),
  criar: (dados: { nome: string; email: string; senha: string }) =>
    api<T.Usuario>('/minha-empresa/profissionais', { method: 'POST', body: dados }),
  alterarAcesso: (profissionalId: string, acao: 'desativar' | 'reativar') =>
    api(`/minha-empresa/profissionais/${id(profissionalId)}/${acao}`, { method: 'POST' }),
}

export const clientes = {
  listar: (pagina: number, telefone?: string) =>
    api<T.Pagina<T.ClienteResumo>>('/minha-empresa/clientes', { query: { pagina, telefone, tamanho: 20 } }),
  todos: () => todas<T.ClienteResumo>('/minha-empresa/clientes'),
  obter: (clienteId: string) => api<T.Cliente>(`/minha-empresa/clientes/${id(clienteId)}`),
  criar: (dados: T.ClienteDados) => api<T.Cliente>('/minha-empresa/clientes', { method: 'POST', body: dados }),
  salvar: (clienteId: string, dados: T.ClienteDados) =>
    api(`/minha-empresa/clientes/${id(clienteId)}`, { method: 'PUT', body: dados }),
  excluir: (clienteId: string) => api(`/minha-empresa/clientes/${id(clienteId)}`, { method: 'DELETE' }),
}

export const servicos = {
  listar: (pagina: number) =>
    api<T.Pagina<T.Servico>>('/minha-empresa/servicos', { query: { pagina, tamanho: 20 } }),
  todos: () => todas<T.Servico>('/minha-empresa/servicos'),
  criar: (dados: T.ServicoDados) => api<T.Servico>('/minha-empresa/servicos', { method: 'POST', body: dados }),
  salvar: (servicoId: string, dados: T.ServicoDados) =>
    api(`/minha-empresa/servicos/${id(servicoId)}`, { method: 'PUT', body: dados }),
  excluir: (servicoId: string) => api(`/minha-empresa/servicos/${id(servicoId)}`, { method: 'DELETE' }),
}

export const agendamentos = {
  periodo: (de: string, ate: string, profissionalId?: string) =>
    todas<T.Agendamento>('/minha-empresa/agendamentos', { de, ate, profissionalId }),
  criar: (dados: { clienteId: string; profissionalId: string; servicoId: string; inicio: string }, idempotencia?: string) =>
    api<T.Agendamento>('/minha-empresa/agendamentos', { method: 'POST', body: dados, idempotencia }),
  encerrar: (agendamentoId: string, acao: 'concluir' | 'cancelar' | 'nao-compareceu') =>
    api(`/minha-empresa/agendamentos/${id(agendamentoId)}/${acao}`, { method: 'POST' }),
}

export const encaixes = {
  listar: (pagina: number, status?: T.StatusEncaixe, profissionalId?: string) =>
    api<T.Pagina<T.Encaixe>>('/minha-empresa/encaixes', { query: { pagina, status, profissionalId, tamanho: 20 } }),
  criar: (
    dados: { clienteId: string; profissionalId: string; servicoId: string; inicioDesejado: string },
    idempotencia?: string,
  ) => api<T.Encaixe>('/minha-empresa/encaixes', { method: 'POST', body: dados, idempotencia }),
  promover: (encaixeId: string) =>
    api<T.Agendamento>(`/minha-empresa/encaixes/${id(encaixeId)}/promover`, { method: 'POST' }),
  cancelar: (encaixeId: string) => api(`/minha-empresa/encaixes/${id(encaixeId)}/cancelar`, { method: 'POST' }),
}

export const pedidos = {
  listar: (pagina: number, status?: T.StatusPedido) =>
    api<T.Pagina<T.Pedido>>('/minha-empresa/pedidos', { query: { pagina, status, tamanho: 20 } }),
  avisoPendentes: () => api<T.AvisoPendentes>('/minha-empresa/pedidos/aviso-pendentes'),
  aceitar: (pedidoId: string, dados: { profissionalId?: string; inicio?: string }) =>
    api<T.Agendamento>(`/minha-empresa/pedidos/${id(pedidoId)}/aceitar`, { method: 'POST', body: dados }),
  recusar: (pedidoId: string, motivo: string | null) =>
    api(`/minha-empresa/pedidos/${id(pedidoId)}/recusar`, { method: 'POST', body: { motivo } }),
}
