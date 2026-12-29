// Espelha os requests e responses de VezzPlataformaApi (src/Vezz.Api/Features).

export type Segmento =
  | 'Barbearia' | 'ManicurePedicure' | 'Estetica' | 'Saude' | 'Alimentacao'
  | 'Automotivo' | 'Pet' | 'Educacao' | 'Outros'
export type StatusEmpresa = 'Ativa' | 'Suspensa'
export type TipoPessoa = 'Fisica' | 'Juridica'
export type StatusPedido = 'Pendente' | 'Aceito' | 'Recusado' | 'Cancelado'
export type StatusEncaixe = 'Aguardando' | 'Atendido' | 'Cancelado'
export type StatusAgendamento = 'Marcado' | 'Concluido' | 'Cancelado' | 'NaoCompareceu'
export type TipoSinal = 'Percentual' | 'ValorFixo'
export type DiaSemana =
  | 'Sunday' | 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday'

export interface Pagina<T> {
  itens: T[]
  numero: number
  tamanho: number
  total: number
}

export interface Token {
  token: string
  expiraEm: string
}

export interface Endereco {
  cep: string
  logradouro: string
  numero: string
  complemento?: string | null
  bairro: string
  cidade: string
  uf: string
  latitude?: number | null
  longitude?: number | null
}

export interface PessoaFisica {
  nomeCompleto: string
  dataNascimento?: string | null
}

export interface PessoaJuridica {
  razaoSocial: string
  inscricaoEstadual?: string | null
  inscricaoMunicipal?: string | null
  responsavelNome: string
  responsavelCpf: string
}

export interface Empresa {
  empresaId: string
  tipoPessoa: TipoPessoa
  nomeFantasia: string
  documento?: string | null
  email: string
  telefone: string
  segmentos: Segmento[]
  status: StatusEmpresa
  criadoEm: string
  pessoaFisica?: PessoaFisica | null
  pessoaJuridica?: PessoaJuridica | null
  endereco?: Endereco | null
}

export interface CriarEmpresa {
  tipoPessoa: TipoPessoa
  nomeFantasia: string
  documento: string
  email: string
  telefone: string
  segmentos: Segmento[]
  dono: { nome: string; email: string; senha: string }
  endereco: Endereco
  pessoaFisica?: PessoaFisica
  pessoaJuridica?: PessoaJuridica
}

export interface Usuario {
  usuarioId: string
  nome: string
  email: string
  perfil: string
}

export interface Horario {
  diaSemana: DiaSemana
  abre: string
  fecha: string
  intervaloInicio?: string | null
  intervaloFim?: string | null
}

export interface Configuracao {
  emiteNotaFiscal: boolean
  aceitaAgendamentoOnline: boolean
  sinal: { ativo: boolean; tipo?: TipoSinal | null; valor?: number | null }
  agendamento: {
    antecedenciaMinimaHoras?: number | null
    antecedenciaMaximaDias?: number | null
    permiteEncaixe: boolean
    limitePendentesAviso?: number | null
    fusoHorario?: string | null
  }
  cancelamento: { prazoHoras?: number | null; retemSinal: boolean }
  horarios: Horario[]
}

export interface Profissional {
  profissionalId: string
  nome: string
  ativo: boolean
}

export interface ClienteResumo {
  clienteId: string
  nome: string
  telefone: string
  veioDoApp: boolean
}

export interface Cliente extends ClienteResumo {
  email?: string | null
  dataNascimento?: string | null
  observacoes?: string | null
  alergias?: string | null
  consentimentoSaudeEm?: string | null
  telefoneVerificado: boolean
  criadoEm: string
}

/** Na edição, campo omitido é apagado: envie sempre todos. */
export interface ClienteDados {
  nome: string
  telefone: string
  email: string | null
  dataNascimento: string | null
  observacoes: string | null
  alergias: string | null
  consentimentoDadosSaude: boolean
}

export interface Servico {
  servicoId: string
  nome: string
  descricao?: string | null
  segmento: Segmento
  preco: number
  duracaoMinutos: number
  ativo: boolean
}

export interface ServicoDados {
  nome: string
  segmento: Segmento
  preco: number
  duracaoMinutos: number
  descricao: string | null
  ativo?: boolean
}

export interface Agendamento {
  agendamentoId: string
  clienteId: string
  profissionalId: string
  servicoId: string
  pedidoId?: string | null
  servicoNome: string
  preco: number
  inicio: string
  fim: string
  status: StatusAgendamento
  /** Só nas respostas do CRM; nulo se o cliente foi excluído. */
  clienteNome?: string | null
}

export interface Pedido {
  pedidoId: string
  clienteId: string
  servicoId: string
  servicoNome: string
  preco: number
  duracaoMinutos: number
  profissionalId?: string | null
  inicioDesejado: string
  observacao?: string | null
  status: StatusPedido
  motivoRecusa?: string | null
  agendamentoId?: string | null
  criadoEm: string
  /** Só nas respostas do CRM; nulo se o cliente foi excluído. */
  clienteNome?: string | null
}

export interface Encaixe {
  encaixeId: string
  clienteId: string
  servicoId: string
  servicoNome: string
  preco: number
  duracaoMinutos: number
  profissionalId: string
  inicioDesejado: string
  observacao?: string | null
  status: StatusEncaixe
  agendamentoId?: string | null
  criadoEm: string
  /** Só nas respostas do CRM; nulo se o cliente foi excluído. */
  clienteNome?: string | null
  /** Só para quem aguarda: o horário desejado já está livre. */
  cabeAgora?: boolean | null
}

export interface AvisoPendentes {
  pendentes: number
  limite?: number | null
  ultrapassado: boolean
}

export interface EmpresaSemUso {
  empresaId: string
  nomeFantasia: string
}

export interface ResumoPlataforma {
  totalEmpresas: number
  ativas: number
  suspensas: number
  visiveisNoApp: number
  novasEm7Dias: number
  novasEm30Dias: number
  agendamentos7Dias: number
  agendamentos30Dias: number
  pedidos7Dias: number
  pedidos30Dias: number
  semUso: EmpresaSemUso[]
  empresasSemDados: number
  emAtraso: number
  vencemEm7Dias: number
  semPlano: number
  receitaMensalPrevista: number
  empresasEmAtraso: EmpresaEmAtraso[]
}

export interface SaudeEmpresa {
  empresaId: string
  status: StatusEmpresa
  visivelNoApp: boolean
  ultimoAcessoDonoEm?: string | null
  profissionaisAtivos: number
  clientes?: number | null
  servicos?: number | null
  agendamentosNoMes?: number | null
  pedidosPendentes?: number | null
  dadosIndisponiveis: boolean
}

export type SituacaoCobranca = 'SemPlano' | 'EmDia' | 'VenceEmBreve' | 'EmAtraso'

export interface Plano {
  planoId: string
  nome: string
  valorMensal: number
  ativo: boolean
}

export interface Assinatura {
  empresaId: string
  planoId?: string | null
  planoNome?: string | null
  valorMensal?: number | null
  venceEm?: string | null
  situacao: SituacaoCobranca
  diasParaVencer?: number | null
}

export interface Pagamento {
  pagamentoId: string
  valor: number
  pagoEm: string
  referenteA: string
  observacao?: string | null
}

export interface PassoOnboarding {
  chave: string
  titulo: string
  feito?: boolean | null
}

export interface Onboarding {
  empresaId: string
  passos: PassoOnboarding[]
  concluidos: number
  total: number
  dadosIndisponiveis: boolean
}

export interface EmpresaEmAtraso {
  empresaId: string
  nomeFantasia: string
  venceEm: string
  diasEmAtraso: number
}

export type TipoEvento = 'LoginRecusado' | 'EmpresaSuspensa' | 'ErroServidor'
export type Recurso = 'NotaFiscal' | 'ListaDeEspera' | 'AgendamentoOnline'

export interface Suporte {
  token: string
  expiraEm: string
  empresaId: string
  empresaNome: string
  acessoSuporteId: string
}

export interface AcessoSuporte {
  acessoSuporteId: string
  empresaId: string
  empresaNome: string
  adminId: string
  adminNome: string
  motivo: string
  em: string
  expiraEm: string
}

export interface Evento {
  eventoId: string
  tipo: TipoEvento
  empresaId?: string | null
  empresaNome?: string | null
  usuarioId?: string | null
  descricao: string
  caminho?: string | null
  statusHttp?: number | null
  em: string
}

export interface Comunicado {
  comunicadoId: string
  titulo: string
  mensagem: string
  inicioEm: string
  fimEm: string
  ativo: boolean
}

export interface RecursoContratado {
  recurso: Recurso
  habilitado: boolean
}
