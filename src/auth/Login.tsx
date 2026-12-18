import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate } from 'react-router'
import { z } from 'zod'
import { auth } from '@/api/endpoints'
import { Aviso, Campo } from '@/components/comum'
import { TelaPublica } from '@/components/TelaPublica'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { aplicarErros } from '@/lib/erros-formulario'
import { carregarLayout } from '@/rotas'
import { inicioDoPerfil } from './inicio'
import { criarSessao, sessaoStore } from './session'
import { useSessao } from './useSessao'

const esquema = z.object({
  email: z.string().trim().min(1, 'Informe o e-mail.'),
  senha: z.string().min(1, 'Informe a senha.').max(100),
})

export function Login() {
  const sessao = useSessao()
  const [falha, setFalha] = useState<string | null>(null)
  const form = useForm({ resolver: zodResolver(esquema), defaultValues: { email: '', senha: '' } })
  const { errors, isSubmitting } = form.formState
  // Baixa o menu enquanto a pessoa digita, para a primeira tela abrir sem espera.
  useEffect(() => {
    void carregarLayout().catch(() => {})
  }, [])

  if (sessao) return <Navigate to={inicioDoPerfil(sessao.perfil)} replace />

  // O aviso de boas-vindas sai do useControleDeSessao, que vê a sessão começar.
  const entrar = form.handleSubmit(async ({ email, senha }) => {
    setFalha(null)
    try {
      const resposta = await auth.login(email, senha)
      const nova = criarSessao(resposta.token, resposta.expiraEm)
      if (nova) sessaoStore.entrar(nova)
      else setFalha('Este acesso não é de uma conta da equipe.')
    } catch (erro) {
      setFalha(aplicarErros(erro, form))
    }
  })

  return (
    <TelaPublica descricao="Pedidos e agendamentos">
      <Aviso erro>{falha ?? sessaoStore.motivoSaida()}</Aviso>
      <form onSubmit={entrar} className="space-y-4 text-left" noValidate>
        <Campo rotulo="E-mail" erro={errors.email?.message}>
          <Input type="email" autoComplete="username" {...form.register('email')} />
        </Campo>
        <Campo rotulo="Senha" erro={errors.senha?.message}>
          <Input type="password" autoComplete="current-password" {...form.register('senha')} />
        </Campo>
        <div className="-mt-2 text-right">
          <Link to="/esqueci-senha" className="text-primary text-sm underline-offset-4 hover:underline">
            Esqueci minha senha
          </Link>
        </div>
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Entrando…' : 'Entrar'}
        </Button>
      </form>
    </TelaPublica>
  )
}
