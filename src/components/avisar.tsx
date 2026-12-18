import { toast } from 'sonner'
import type { TipoAviso } from './AvisoProgresso'

const DURACAO = 4000

/** Mostra o aviso com barra de progresso. O componente vem sob demanda, fora do pacote inicial. */
export function avisar(tipo: TipoAviso, titulo: string, descricao?: string) {
  void import('./AvisoProgresso')
    .then(({ AvisoProgresso }) =>
      toast.custom(
        (id) => <AvisoProgresso id={id} tipo={tipo} titulo={titulo} descricao={descricao} duracao={DURACAO} />,
        { duration: DURACAO },
      ),
    )
    // Sem o arquivo (rede caiu), fica o aviso simples.
    .catch(() => toast(titulo, { description: descricao }))
}
