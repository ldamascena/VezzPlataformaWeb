import type { ReactNode } from 'react'
import { Logo } from '@/components/Logo'
import { SeletorTema } from '@/components/SeletorTema'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

/** Cartão centralizado das telas sem menu: entrar, esqueci a senha e página não encontrada. */
export function TelaPublica({ titulo, descricao, children }: { titulo?: string; descricao: string; children: ReactNode }) {
  return (
    <div className="bg-muted flex min-h-screen flex-col items-center justify-center gap-4 p-4">
      <Card className="w-full max-w-sm text-center">
        <CardHeader className="justify-items-center">
          <CardTitle>
            {titulo ? (
              <>
                <Logo className="mb-3 text-3xl" />
                <h1 className="text-xl font-semibold">{titulo}</h1>
              </>
            ) : (
              <h1><Logo className="text-3xl" /></h1>
            )}
          </CardTitle>
          <CardDescription>{descricao}</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
      <SeletorTema />
    </div>
  )
}
