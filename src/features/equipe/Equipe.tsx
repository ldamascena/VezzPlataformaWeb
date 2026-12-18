import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { profissionais } from '@/api/endpoints'
import { useEhDono, useSessao } from '@/auth/useSessao'
import { Aviso, Campo, Estado, Titulo } from '@/components/comum'
import { Confirmar } from '@/components/Confirmar'
import { Janela } from '@/components/Janela'
import { Situacao } from '@/components/Situacao'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useAcao } from '@/components/useAcao'
import { aplicarErros } from '@/lib/erros-formulario'
import * as v from '@/lib/validacao'

const esquema = z.object({ nome: v.nome, email: v.email, senha: v.senha })

function NovoProfissional({ aoFechar }: { aoFechar: () => void }) {
  const cache = useQueryClient()
  const [falha, setFalha] = useState<string | null>(null)
  const form = useForm({ resolver: zodResolver(esquema), defaultValues: { nome: '', email: '', senha: '' } })
  const { errors: e, isSubmitting } = form.formState

  const salvar = form.handleSubmit(async (dados) => {
    setFalha(null)
    try {
      await profissionais.criar(dados)
      await cache.invalidateQueries({ queryKey: ['profissionais'] })
      toast.success('Profissional cadastrado.')
      aoFechar()
    } catch (erro) {
      setFalha(aplicarErros(erro, form))
    }
  })

  return (
    <Janela
      titulo="Novo profissional"
      descricao="Anote a senha: a API ainda não permite trocá-la ou recuperá-la."
      aoFechar={aoFechar}
    >
      <form onSubmit={salvar} className="space-y-4" noValidate>
        <Campo rotulo="Nome" erro={e.nome?.message}><Input {...form.register('nome')} /></Campo>
        <Campo rotulo="E-mail de acesso" erro={e.email?.message}>
          <Input type="email" autoComplete="off" {...form.register('email')} />
        </Campo>
        <Campo rotulo="Senha" erro={e.senha?.message}>
          <Input type="password" autoComplete="new-password" {...form.register('senha')} />
        </Campo>
        <Aviso erro>{falha}</Aviso>
        <Button type="submit" disabled={isSubmitting}>Cadastrar</Button>
      </form>
    </Janela>
  )
}

export function Equipe() {
  const dono = useEhDono()
  const euId = useSessao()?.usuarioId
  const [novo, setNovo] = useState(false)
  const consulta = useQuery({ queryKey: ['profissionais'], queryFn: profissionais.listar })
  const alterar = useAcao(
    ({ id, acao }: { id: string; acao: 'desativar' | 'reativar' }) => profissionais.alterarAcesso(id, acao),
    { sucesso: 'Acesso atualizado.', atualizar: [['profissionais']] },
  )

  return (
    <>
      <Titulo acoes={dono && <Button onClick={() => setNovo(true)}>Novo profissional</Button>}>Equipe</Titulo>
      <Estado carregando={consulta.isPending} erro={consulta.error} vazio={consulta.data?.length === 0 && 'Nenhum profissional.'}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Situação</TableHead>
              {dono && <TableHead className="text-right">Ações</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {consulta.data?.map((p) => (
              <TableRow key={p.profissionalId}>
                <TableCell className="font-medium">
                  {p.nome} {p.profissionalId === euId && <span className="text-muted-foreground">(você)</span>}
                </TableCell>
                <TableCell>
                  <Situacao de="profissional" valor={p.ativo ? 'Ativo' : 'Desativado'} />
                </TableCell>
                {dono && (
                  <TableCell className="text-right">
                    {p.profissionalId !== euId && (
                      <Confirmar
                        rotulo={p.ativo ? 'Desativar' : 'Reativar'}
                        titulo={p.ativo ? `Desativar ${p.nome}?` : `Reativar ${p.nome}?`}
                        descricao={
                          p.ativo
                            ? 'O acesso é bloqueado. Os agendamentos já marcados continuam.'
                            : 'O acesso é liberado novamente.'
                        }
                        aoConfirmar={() =>
                          alterar.mutate({ id: p.profissionalId, acao: p.ativo ? 'desativar' : 'reativar' })
                        }
                      />
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Estado>
      {novo && <NovoProfissional aoFechar={() => setNovo(false)} />}
    </>
  )
}
