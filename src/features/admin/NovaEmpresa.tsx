import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { empresas } from '@/api/endpoints'
import type { Segmento } from '@/api/types'
import { Aviso, Campo, InputMascarado, Marcador, Selecao, Titulo } from '@/components/comum'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { aplicarErros } from '@/lib/erros-formulario'
import { SEGMENTOS } from '@/lib/formatos'
import * as m from '@/lib/mascaras'
import { EMPRESA_INICIAL, esquemaEmpresa, paraRequest } from './empresa-formulario'
import { useBuscaCep } from './useBuscaCep'

const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ')

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader><CardTitle>{titulo}</CardTitle></CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">{children}</CardContent>
    </Card>
  )
}

export function NovaEmpresa() {
  const navegar = useNavigate()
  const cache = useQueryClient()
  const [falha, setFalha] = useState<string | null>(null)
  const form = useForm({ resolver: zodResolver(esquemaEmpresa), defaultValues: EMPRESA_INICIAL })
  const { errors: e, isSubmitting } = form.formState
  const tipo = useWatch({ control: form.control, name: 'tipoPessoa' })
  const campo = form.register
  const { aoMudarCep, mensagemCep } = useBuscaCep(form)

  const salvar = form.handleSubmit(async (dados) => {
    setFalha(null)
    try {
      const { empresa } = await empresas.criar(paraRequest({ ...dados, segmentos: dados.segmentos as Segmento[] }))
      await cache.invalidateQueries({ queryKey: ['empresas'] })
      toast.success('Empresa cadastrada.')
      navegar(`/admin/empresas/${empresa.empresaId}`)
    } catch (erro) {
      setFalha(aplicarErros(erro, form) ?? 'Confira os campos destacados.')
    }
  })

  return (
    <>
      <Titulo>Nova empresa</Titulo>
      <form onSubmit={salvar} className="max-w-3xl space-y-4" noValidate>
        <Secao titulo="Empresa">
          <Campo rotulo="Tipo de pessoa" erro={e.tipoPessoa?.message}>
            <Selecao {...campo('tipoPessoa', { onChange: () => form.setValue('documento', '') })}>
              <option value="Juridica">Jurídica (CNPJ)</option>
              <option value="Fisica">Física (CPF)</option>
            </Selecao>
          </Campo>
          <Campo rotulo={tipo === 'Fisica' ? 'CPF' : 'CNPJ'} erro={e.documento?.message}>
            <InputMascarado
              mascara={tipo === 'Fisica' ? m.cpf : m.cnpj}
              placeholder={tipo === 'Fisica' ? '000.000.000-00' : '00.000.000/0000-00'}
              {...campo('documento')}
            />
          </Campo>
          <Campo rotulo="Nome fantasia" erro={e.nomeFantasia?.message}><Input {...campo('nomeFantasia')} /></Campo>
          <Campo rotulo="E-mail" erro={e.email?.message}><Input type="email" {...campo('email')} /></Campo>
          <Campo rotulo="Telefone com DDD" erro={e.telefone?.message}><InputMascarado type="tel" mascara={m.telefone} {...campo('telefone')} /></Campo>
          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-medium">Segmentos</legend>
            {Object.entries(SEGMENTOS).map(([valor, rotulo]) => (
              <Marcador key={valor} rotulo={rotulo} value={valor} {...campo('segmentos')} />
            ))}
            {e.segmentos && <p className="text-destructive text-xs">{e.segmentos.message}</p>}
          </fieldset>
        </Secao>

        {tipo === 'Fisica' ? (
          <Secao titulo="Pessoa física">
            <Campo rotulo="Nome completo" erro={e.pessoaFisica?.nomeCompleto?.message}>
              <Input {...campo('pessoaFisica.nomeCompleto')} />
            </Campo>
            <Campo rotulo="Nascimento (opcional)" erro={e.pessoaFisica?.dataNascimento?.message}>
              <Input type="date" {...campo('pessoaFisica.dataNascimento')} />
            </Campo>
          </Secao>
        ) : (
          <Secao titulo="Pessoa jurídica">
            <Campo rotulo="Razão social" className="sm:col-span-2" erro={e.pessoaJuridica?.razaoSocial?.message}>
              <Input {...campo('pessoaJuridica.razaoSocial')} />
            </Campo>
            <Campo rotulo="Inscrição estadual (opcional)" erro={e.pessoaJuridica?.inscricaoEstadual?.message}>
              <Input {...campo('pessoaJuridica.inscricaoEstadual')} />
            </Campo>
            <Campo rotulo="Inscrição municipal (opcional)" erro={e.pessoaJuridica?.inscricaoMunicipal?.message}>
              <Input {...campo('pessoaJuridica.inscricaoMunicipal')} />
            </Campo>
            <Campo rotulo="Nome do responsável" erro={e.pessoaJuridica?.responsavelNome?.message}>
              <Input {...campo('pessoaJuridica.responsavelNome')} />
            </Campo>
            <Campo rotulo="CPF do responsável" erro={e.pessoaJuridica?.responsavelCpf?.message}>
              <InputMascarado inputMode="numeric" mascara={m.cpf} {...campo('pessoaJuridica.responsavelCpf')} />
            </Campo>
          </Secao>
        )}

        <Secao titulo="Endereço">
          <Campo rotulo="CEP" ajuda={mensagemCep} erro={e.endereco?.cep?.message}>
            <InputMascarado
              inputMode="numeric"
              mascara={m.cep}
              {...campo('endereco.cep', { onChange: (evento) => void aoMudarCep(evento.target.value) })}
            />
          </Campo>
          <Campo rotulo="Logradouro" erro={e.endereco?.logradouro?.message}>
            <Input {...campo('endereco.logradouro')} />
          </Campo>
          <Campo rotulo="Número" erro={e.endereco?.numero?.message}><Input {...campo('endereco.numero')} /></Campo>
          <Campo rotulo="Complemento (opcional)" erro={e.endereco?.complemento?.message}>
            <Input {...campo('endereco.complemento')} />
          </Campo>
          <Campo rotulo="Bairro" erro={e.endereco?.bairro?.message}><Input {...campo('endereco.bairro')} /></Campo>
          <Campo rotulo="Cidade" erro={e.endereco?.cidade?.message}><Input {...campo('endereco.cidade')} /></Campo>
          <Campo rotulo="UF" erro={e.endereco?.uf?.message}>
            <Selecao {...campo('endereco.uf')}>
              <option value="">Escolha</option>
              {UFS.map((uf) => <option key={uf}>{uf}</option>)}
            </Selecao>
          </Campo>
          <div />
          <Campo rotulo="Latitude (opcional)" erro={e.endereco?.latitude?.message}>
            <Input {...campo('endereco.latitude')} />
          </Campo>
          <Campo rotulo="Longitude (opcional)" erro={e.endereco?.longitude?.message}>
            <Input {...campo('endereco.longitude')} />
          </Campo>
        </Secao>

        <Secao titulo="Dono (primeiro acesso)">
          <Campo rotulo="Nome" erro={e.dono?.nome?.message}><Input {...campo('dono.nome')} /></Campo>
          <Campo rotulo="E-mail de acesso" erro={e.dono?.email?.message}>
            <Input type="email" autoComplete="off" {...campo('dono.email')} />
          </Campo>
          <Campo rotulo="Senha" erro={e.dono?.senha?.message}>
            <Input type="password" autoComplete="new-password" {...campo('dono.senha')} />
          </Campo>
        </Secao>

        <Aviso erro>{falha}</Aviso>
        <div className="flex gap-2">
          <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Salvando…' : 'Cadastrar empresa'}</Button>
          <Button variant="outline" asChild><Link to="/admin/empresas">Cancelar</Link></Button>
        </div>
      </form>
    </>
  )
}
