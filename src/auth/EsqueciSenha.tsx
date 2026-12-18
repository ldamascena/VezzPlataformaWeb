import { Link } from 'react-router'
import { TelaPublica } from '@/components/TelaPublica'
import { Button } from '@/components/ui/button'

// O Vezz ainda não redefine senhas: a API não tem esse fluxo nem envia e-mails.
// Quando tiver, esta tela passa a pedir o e-mail e enviar o link.
export function EsqueciSenha() {
  return (
    <TelaPublica titulo="Esqueci minha senha" descricao="A redefinição pelo Vezz ainda não está disponível.">
      <div className="space-y-4 text-left text-sm">
        <p>Para voltar a entrar, fale com quem criou o seu acesso:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Profissional:</strong> procure o dono da empresa.
          </li>
          <li>
            <strong>Dono da empresa:</strong> procure o suporte da plataforma Vezz.
          </li>
        </ul>
        <Button asChild variant="outline" className="w-full">
          <Link to="/entrar">Voltar para entrar</Link>
        </Button>
      </div>
    </TelaPublica>
  )
}
