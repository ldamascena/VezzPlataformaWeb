import { z } from 'zod'
import type { CriarEmpresa, Segmento } from '@/api/types'
import { soDigitos } from '@/lib/formatos'
import * as v from '@/lib/validacao'

const coordenada = z
  .string()
  .refine((t) => t.trim() === '' || Number.isFinite(Number(t.replace(',', '.'))), 'Número inválido.')

export const esquemaEmpresa = z
  .object({
    tipoPessoa: z.enum(['Fisica', 'Juridica']),
    nomeFantasia: v.nome,
    documento: z.string(),
    email: v.email,
    telefone: v.telefoneEmpresa,
    segmentos: z.array(z.string()).min(1, 'Escolha ao menos um segmento.'),
    dono: z.object({ nome: v.nome, email: v.email, senha: v.senha }),
    endereco: z.object({
      cep: z.string().refine((t) => /^\d{5}-?\d{3}$/.test(t.trim()), 'CEP com 8 dígitos.'),
      logradouro: v.obrigatorio,
      numero: v.obrigatorio,
      complemento: z.string().max(100),
      bairro: v.obrigatorio,
      cidade: v.obrigatorio,
      uf: z.string().min(2, 'Escolha a UF.'),
      latitude: coordenada,
      longitude: coordenada,
    }),
    pessoaFisica: z.object({ nomeCompleto: z.string(), dataNascimento: z.string() }),
    pessoaJuridica: z.object({
      razaoSocial: z.string(),
      inscricaoEstadual: z.string().max(20, 'Máximo de 20 caracteres.'),
      inscricaoMunicipal: z.string().max(20, 'Máximo de 20 caracteres.'),
      responsavelNome: z.string(),
      responsavelCpf: z.string(),
    }),
  })
  // Só o bloco do tipo escolhido é validado.
  .superRefine((d, ctx) => {
    const erro = (caminho: string[], message: string) => ctx.addIssue({ code: 'custom', path: caminho, message })
    const entre = (texto: string, maximo: number) => texto.trim().length >= 2 && texto.trim().length <= maximo

    if (d.tipoPessoa === 'Fisica') {
      if (!v.cpfValido(d.documento)) erro(['documento'], 'CPF inválido.')
      if (!entre(d.pessoaFisica.nomeCompleto, 100)) erro(['pessoaFisica', 'nomeCompleto'], 'De 2 a 100 caracteres.')
    } else {
      if (!v.cnpjValido(d.documento)) erro(['documento'], 'CNPJ inválido.')
      if (!entre(d.pessoaJuridica.razaoSocial, 150)) erro(['pessoaJuridica', 'razaoSocial'], 'De 2 a 150 caracteres.')
      if (!entre(d.pessoaJuridica.responsavelNome, 100))
        erro(['pessoaJuridica', 'responsavelNome'], 'De 2 a 100 caracteres.')
      if (!v.cpfValido(d.pessoaJuridica.responsavelCpf)) erro(['pessoaJuridica', 'responsavelCpf'], 'CPF inválido.')
    }
    const { latitude, longitude } = d.endereco
    if (!latitude.trim() !== !longitude.trim())
      erro(['endereco', latitude.trim() ? 'longitude' : 'latitude'], 'Informe as duas coordenadas ou nenhuma.')
  })

export type FormularioEmpresa = z.infer<typeof esquemaEmpresa>

export const EMPRESA_INICIAL: FormularioEmpresa = {
  tipoPessoa: 'Juridica',
  nomeFantasia: '', documento: '', email: '', telefone: '', segmentos: [],
  dono: { nome: '', email: '', senha: '' },
  endereco: {
    cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '', latitude: '', longitude: '',
  },
  pessoaFisica: { nomeCompleto: '', dataNascimento: '' },
  pessoaJuridica: {
    razaoSocial: '', inscricaoEstadual: '', inscricaoMunicipal: '', responsavelNome: '', responsavelCpf: '',
  },
}

const numero = (texto: string) => (texto.trim() ? Number(texto.replace(',', '.')) : null)

export function paraRequest(d: FormularioEmpresa & { segmentos: Segmento[] }): CriarEmpresa {
  const comum = {
    tipoPessoa: d.tipoPessoa,
    nomeFantasia: d.nomeFantasia,
    documento: v.limparDocumento(d.documento),
    email: d.email,
    // O telefone da empresa não aceita formatação.
    telefone: soDigitos(d.telefone),
    segmentos: d.segmentos,
    dono: d.dono,
    endereco: {
      ...d.endereco,
      complemento: v.vazioParaNulo(d.endereco.complemento),
      latitude: numero(d.endereco.latitude),
      longitude: numero(d.endereco.longitude),
    },
  }

  // A API exige apenas o bloco do tipo escolhido.
  if (d.tipoPessoa === 'Fisica')
    return {
      ...comum,
      pessoaFisica: {
        nomeCompleto: d.pessoaFisica.nomeCompleto,
        dataNascimento: d.pessoaFisica.dataNascimento || null,
      },
    }

  const pj = d.pessoaJuridica
  return {
    ...comum,
    pessoaJuridica: {
      ...pj,
      inscricaoEstadual: v.vazioParaNulo(pj.inscricaoEstadual),
      inscricaoMunicipal: v.vazioParaNulo(pj.inscricaoMunicipal),
      responsavelCpf: v.limparDocumento(pj.responsavelCpf),
    },
  }
}
