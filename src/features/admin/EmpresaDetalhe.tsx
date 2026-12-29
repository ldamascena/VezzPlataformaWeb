import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { empresas } from '@/api/endpoints'
import { Estado, Titulo } from '@/components/comum'
import { Confirmar } from '@/components/Confirmar'
import { Button } from '@/components/ui/button'
import { useAcao } from '@/components/useAcao'
import { EntrarComoSuporte } from '@/features/admin/EntrarComoSuporte'
import { RecursosDaEmpresa } from '@/features/admin/RecursosDaEmpresa'
import { CobrancaDaEmpresa } from '@/features/admin/CobrancaDaEmpresa'
import { OnboardingDaEmpresa } from '@/features/admin/OnboardingDaEmpresa'
import { SaudeDaEmpresa } from '@/features/admin/SaudeDaEmpresa'
import { DadosDaEmpresa } from '@/features/empresa/DadosDaEmpresa'

export function EmpresaDetalhe() {
  const { empresaId = '' } = useParams()
  const consulta = useQuery({ queryKey: ['empresas', 'detalhe', empresaId], queryFn: () => empresas.obter(empresaId) })
  const alterar = useAcao((acao: 'suspender' | 'reativar') => empresas.alterarStatus(empresaId, acao), {
    sucesso: 'Situação atualizada.',
    atualizar: [['empresas']],
  })
  const empresa = consulta.data
  const suspensa = empresa?.status === 'Suspensa'

  return (
    <>
      <Titulo
        acoes={
          <>
            <Button variant="outline" size="sm" asChild><Link to="/admin/empresas">Voltar</Link></Button>
            {empresa && !suspensa && <EntrarComoSuporte empresaId={empresa.empresaId} empresaNome={empresa.nomeFantasia} />}
            {empresa && (
              <Confirmar
                rotulo={suspensa ? 'Reativar' : 'Suspender'}
                variante={suspensa ? 'default' : 'destructive'}
                titulo={suspensa ? 'Reativar a empresa?' : 'Suspender a empresa?'}
                descricao={suspensa ? 'A equipe volta a ter acesso.' : 'Toda a equipe perde o acesso até a reativação.'}
                desabilitado={alterar.isPending}
                aoConfirmar={() => alterar.mutate(suspensa ? 'reativar' : 'suspender')}
              />
            )}
          </>
        }
      >
        {empresa?.nomeFantasia ?? 'Empresa'}
      </Titulo>
      <Estado carregando={consulta.isPending} erro={consulta.error}>
        {empresa && (
          <div className="space-y-4">
            <SaudeDaEmpresa empresaId={empresa.empresaId} />
            <div className="grid gap-4 lg:grid-cols-2">
              <OnboardingDaEmpresa empresaId={empresa.empresaId} />
              <CobrancaDaEmpresa empresaId={empresa.empresaId} />
            </div>
            <RecursosDaEmpresa empresaId={empresa.empresaId} />
            <DadosDaEmpresa empresa={empresa} />
          </div>
        )}
      </Estado>
    </>
  )
}
