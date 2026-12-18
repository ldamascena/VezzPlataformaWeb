import type { ReactNode } from 'react'
import type { Empresa } from '@/api/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatarDia } from '@/lib/datas'
import { cep, documento, SEGMENTOS, telefone } from '@/lib/formatos'

function Bloco({ titulo, itens }: { titulo: string; itens: [string, ReactNode][] }) {
  return (
    <Card>
      <CardHeader><CardTitle>{titulo}</CardTitle></CardHeader>
      <CardContent>
        <dl className="space-y-2 text-sm">
          {itens.filter(([, valor]) => valor).map(([rotulo, valor]) => (
            <div key={rotulo}>
              <dt className="text-muted-foreground text-xs">{rotulo}</dt>
              <dd className="break-words">{valor}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  )
}

export function DadosDaEmpresa({ empresa }: { empresa: Empresa }) {
  const { pessoaFisica: pf, pessoaJuridica: pj, endereco: e } = empresa
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Bloco
        titulo="Empresa"
        itens={[
          ['Nome fantasia', empresa.nomeFantasia],
          ['Documento', empresa.documento && documento(empresa.documento)],
          ['E-mail', empresa.email],
          ['Telefone', telefone(empresa.telefone)],
          ['Segmentos', empresa.segmentos.map((s) => SEGMENTOS[s]).join(', ')],
          ['Situação', empresa.status],
        ]}
      />
      {e && (
        <Bloco
          titulo="Endereço"
          itens={[
            ['Logradouro', [e.logradouro, e.numero, e.complemento].filter(Boolean).join(', ')],
            ['Bairro', e.bairro],
            ['Cidade', `${e.cidade} - ${e.uf}`],
            ['CEP', cep(e.cep)],
            ['Coordenadas', e.latitude != null && `${e.latitude}, ${e.longitude}`],
          ]}
        />
      )}
      {pf && (
        <Bloco
          titulo="Pessoa física"
          itens={[
            ['Nome completo', pf.nomeCompleto],
            ['Nascimento', pf.dataNascimento && formatarDia(pf.dataNascimento)],
          ]}
        />
      )}
      {pj && (
        <Bloco
          titulo="Pessoa jurídica"
          itens={[
            ['Razão social', pj.razaoSocial],
            ['Inscrição estadual', pj.inscricaoEstadual],
            ['Inscrição municipal', pj.inscricaoMunicipal],
            ['Responsável', pj.responsavelNome],
            ['CPF do responsável', documento(pj.responsavelCpf)],
          ]}
        />
      )}
    </div>
  )
}
