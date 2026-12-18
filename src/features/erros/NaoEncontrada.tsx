import { Link, useLocation } from 'react-router'
import { inicioDoPerfil } from '@/auth/inicio'
import { useSessao } from '@/auth/useSessao'
import { TelaPublica } from '@/components/TelaPublica'
import { Button } from '@/components/ui/button'

export function NaoEncontrada() {
  const sessao = useSessao()
  const { pathname } = useLocation()
  const destino = sessao ? inicioDoPerfil(sessao.perfil) : '/entrar'

  return (
    <TelaPublica titulo="Página não encontrada" descricao="O endereço pode ter mudado ou estar digitado errado.">
      <div className="space-y-4">
        <p className="text-muted-foreground font-mono text-xs break-all">{pathname}</p>
        <Button asChild className="w-full">
          <Link to={destino}>{sessao ? 'Voltar ao início' : 'Ir para entrar'}</Link>
        </Button>
      </div>
    </TelaPublica>
  )
}
