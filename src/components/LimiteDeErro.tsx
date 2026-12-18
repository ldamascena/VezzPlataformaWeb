import { Component, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'

/** Evita a tela em branco se o arquivo de uma tela não puder ser baixado (rede ou nova versão publicada). */
export class LimiteDeErro extends Component<{ children: ReactNode }, { falhou: boolean }> {
  state = { falhou: false }

  static getDerivedStateFromError() {
    return { falhou: true }
  }

  render() {
    if (!this.state.falhou) return this.props.children
    return (
      <div className="space-y-3" role="alert">
        <p>Não foi possível abrir esta tela.</p>
        <Button onClick={() => window.location.reload()}>Recarregar</Button>
      </div>
    )
  }
}
