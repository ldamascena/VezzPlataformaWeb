import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { empresas } from '@/api/endpoints'
import { criarSessao, sessaoStore } from '@/auth/session'
import { Aviso, Campo } from '@/components/comum'
import { Janela } from '@/components/Janela'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

function Formulario({ empresaId, empresaNome, aoFechar }: { empresaId: string; empresaNome: string; aoFechar: () => void }) {
  const navegar = useNavigate()
  const cache = useQueryClient()
  const [motivo, setMotivo] = useState('')
  const [falha, setFalha] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const valido = motivo.trim().length >= 10 && motivo.trim().length <= 300

  async function entrar() {
    setFalha(null)
    setEnviando(true)
    try {
      const suporte = await empresas.iniciarSuporte(empresaId, motivo.trim())
      const sessao = criarSessao(suporte.token, suporte.expiraEm)
      if (!sessao) throw new Error('Não foi possível abrir o acesso de suporte.')
      cache.clear()
      sessaoStore.entrarComoSuporte(sessao, suporte.empresaId, suporte.empresaNome)
      navegar('/agenda')
    } catch (erro) {
      setFalha(erro instanceof Error ? erro.message : 'Não foi possível abrir o acesso de suporte.')
      setEnviando(false)
    }
  }

  return (
    <Janela
      titulo={`Entrar em ${empresaNome} como suporte`}
      descricao="O acesso dura 30 minutos, é só para consulta e não mostra dados pessoais de clientes. Fica registrado com o seu nome, a data e o motivo."
      aoFechar={aoFechar}
    >
      <form className="space-y-4" onSubmit={(ev) => { ev.preventDefault(); if (valido) void entrar() }} noValidate>
        <Campo rotulo="Motivo (de 10 a 300 caracteres)">
          <Textarea value={motivo} maxLength={300} onChange={(ev) => setMotivo(ev.target.value)} />
        </Campo>
        <Aviso erro>{falha}</Aviso>
        <Button type="submit" disabled={!valido || enviando}>Entrar como suporte</Button>
      </form>
    </Janela>
  )
}

export function EntrarComoSuporte({ empresaId, empresaNome }: { empresaId: string; empresaNome: string }) {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setAberto(true)}>Entrar como suporte</Button>
      {aberto && <Formulario empresaId={empresaId} empresaNome={empresaNome} aoFechar={() => setAberto(false)} />}
    </>
  )
}
