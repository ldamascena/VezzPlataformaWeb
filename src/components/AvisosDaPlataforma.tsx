import { useQuery, useQueryClient } from '@tanstack/react-query'
import { EyeIcon, MegaphoneIcon, XIcon } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { minhaEmpresa } from '@/api/endpoints'
import { sessaoStore } from '@/auth/session'
import { useSessao } from '@/auth/useSessao'
import { Button } from '@/components/ui/button'

/** Avisos do Vezz para quem usa o painel da empresa (ex.: manutenção). Cada um pode ser dispensado. */
export function AvisosDaPlataforma() {
  const [dispensados, setDispensados] = useState<string[]>([])
  const consulta = useQuery({ queryKey: ['comunicados'], queryFn: minhaEmpresa.comunicados, staleTime: 5 * 60_000 })
  // Uma resposta fora do formato esperado não pode derrubar o painel: sem avisos é o melhor palpite.
  const avisos = (Array.isArray(consulta.data) ? consulta.data : []).filter((c) => !dispensados.includes(c.comunicadoId))
  if (avisos.length === 0) return null

  return (
    <div className="mb-4 space-y-2" aria-label="Avisos do Vezz">
      {avisos.map((c) => (
        <div key={c.comunicadoId} role="status" className="bg-muted flex items-start gap-3 rounded-md border p-3 text-sm">
          <MegaphoneIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-medium">{c.titulo}</p>
            <p className="text-muted-foreground break-words whitespace-pre-line">{c.mensagem}</p>
          </div>
          <Button
            variant="ghost" size="icon-sm" title="Dispensar aviso"
            onClick={() => setDispensados((atuais) => [...atuais, c.comunicadoId])}
          >
            <XIcon aria-hidden />
            <span className="sr-only">Dispensar aviso</span>
          </Button>
        </div>
      ))}
    </div>
  )
}

/** Faixa fixa enquanto o administrador está na empresa como suporte. */
export function FaixaDeSuporte() {
  const sessao = useSessao()
  const navegar = useNavigate()
  const cache = useQueryClient()
  const suporte = sessao?.suporte
  if (!suporte) return null

  return (
    <div role="alert" className="mb-4 flex flex-wrap items-center gap-3 rounded-md border border-amber-500 bg-amber-50 p-3 text-sm text-amber-950 dark:bg-amber-950 dark:text-amber-50">
      <EyeIcon className="size-4 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">
        Modo suporte em <strong>{suporte.empresaNome}</strong>: só consulta, sem dados pessoais de clientes. Este acesso foi registrado.
      </span>
      <Button
        size="sm" variant="outline"
        onClick={() => {
          cache.clear()
          sessaoStore.sairDoSuporte()
          navegar(`/admin/empresas/${suporte.empresaId}`)
        }}
      >
        Sair do suporte
      </Button>
    </div>
  )
}
