import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate } from 'react-router'
import { z } from 'zod'
import { auth } from '@/api/endpoints'
import { Aviso, Campo } from '@/components/comum'
import { Logo } from '@/components/Logo'
import { SeletorTema } from '@/components/SeletorTema'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { aplicarErros } from '@/lib/erros-formulario'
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

  if (sessao) return <Navigate to={inicioDoPerfil(sessao.perfil)} replace />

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
    <div className="bg-muted flex min-h-screen flex-col items-center justify-center gap-4 p-4">
      <Card className="w-full max-w-sm text-center">
        <CardHeader className="justify-items-center">
          <CardTitle>
            <h1><Logo className="text-3xl" /></h1>
          </CardTitle>
          <CardDescription>Pedidos e agendamentos</CardDescription>
        </CardHeader>
        <CardContent>
          <Aviso erro>{falha ?? sessaoStore.motivoSaida()}</Aviso>
          <form onSubmit={entrar} className="space-y-4 text-left" noValidate>
            <Campo rotulo="E-mail" erro={errors.email?.message}>
              <Input type="email" autoComplete="username" {...form.register('email')} />
            </Campo>
            <Campo rotulo="Senha" erro={errors.senha?.message}>
              <Input type="password" autoComplete="current-password" {...form.register('senha')} />
            </Campo>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Entrando…' : 'Entrar'}
            </Button>
          </form>
        </CardContent>
      </Card>
      <SeletorTema />
    </div>
  )
}
