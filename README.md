# Vezz Web

Frontend do [VezzPlataformaApi](https://github.com/ldamascena/VezzPlataformaApi): pedidos e agendamentos para estabelecimentos em geral. Tem o painel do estabelecimento (dono e profissionais) e o painel da plataforma (administrador).

React, TypeScript, Vite, Tailwind, shadcn/ui, React Router, TanStack Query, react-hook-form e zod.

## Como rodar

1. Suba a API (no repositório do backend, com o PostgreSQL rodando):
   ```
   dotnet run --project src/Vezz.Api
   ```
   Aguarde `http://localhost:5080/health/ready` responder.
2. Neste repositório:
   ```
   npm install
   npm run dev
   ```
3. Abra o endereço mostrado (normalmente `http://localhost:5173`) e entre com o admin configurado na API (`Admin:Email` e `Admin:Senha`).

Se a API estiver em outro endereço (Docker usa `http://localhost:8080`), crie um arquivo `.env.local` com `VEZZ_API_URL=http://localhost:8080`.

## Comandos

| Comando | Faz |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | confere os tipos e gera `dist/` |
| `npm test` | testes |
| `npm run lint` | análise estática |

## Estrutura

```
src/
  api/         cliente HTTP, tipos e endpoints
  auth/        sessão, login e rotas por perfil
  components/  layout e componentes comuns (ui/ vem do shadcn)
  features/    uma pasta por área
  lib/         datas, formatos e validações
```

## Visual

As cores são tokens em `src/index.css`, nos temas claro e escuro. Para trocar a cor da marca, altere o matiz (último número) de `primary`, `ring` e `sidebar-*`. O tema segue o sistema, com um botão para fixar claro ou escuro.

## Skills do Claude Code

Em `.claude/skills/` há cópias de duas skills de terceiros (licença MIT): `vercel-react-best-practices` ([vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills)) e `tailwind-design-system` ([wshobson/agents](https://github.com/wshobson/agents)). Elas não se atualizam sozinhas.

## Fluxo de trabalho

`develop` e `main` não recebem push direto: tudo entra por PR. O fluxo é o mesmo do VezzPlataformaApi.

### Funcionalidade
1. Crie a branch a partir da `develop`: `git switch -c feature/minha-mudanca origin/develop`.
2. Faça os commits e `git push -u origin feature/minha-mudanca`.
3. A esteira roda as verificações e, se passarem, abre a PR para a `develop`.
4. Faça o merge.

### Release
Cada merge na `develop` cria a branch `release/vX.Y.Z`, um release em rascunho e a PR para a `main`. Ele substitui o rascunho anterior, se houver. O merge dessa PR publica a versão.

A versão sobe o último número. Para subir o do meio ou o primeiro, coloque o rótulo `versao:minor` ou `versao:major` na PR da feature antes do merge.

### Correção urgente
1. Crie a branch a partir da `main`: `git switch -c hotfix/minha-correcao origin/main`.
2. Faça o push. A esteira abre a PR para a `main`.
3. O merge publica a versão e abre a PR de volta para a `develop`. Faça o merge dela também.

Se essa volta tiver conflito, resolva em uma branch `feature/` criada da `develop`, juntando a `main` nela.

### O que a esteira verifica
- `ci / build-e-testes`: `npm ci`, lint, testes e build (com checagem de tipos).
- `ci / segredos`: procura senhas e chaves no histórico (gitleaks).
- `ci / pacotes-vulneraveis`: `npm audit`, falhando em vulnerabilidade alta ou crítica.

## Publicação

Ambiente de teste no Render, como site estático (plano gratuito), ao lado da API. O `render.yaml` traz o build e as regras de roteamento:

- `/api/*` é repassado para a API (`https://vezz-teste.onrender.com`). A API **não tem CORS**; assim o navegador fala só com o site e nada muda nela. É o mesmo papel do proxy do Vite em desenvolvimento.
- qualquer outro caminho devolve o `index.html`, para `/agenda`, `/clientes`... abrirem ao recarregar a página.

1. No [Render](https://render.com), use **New > Blueprint** com este repositório. Não há variáveis para preencher.
2. O site publica a `main` quando as verificações do GitHub passam: o merge da PR de release é o que publica.
3. Se o endereço da API mudar, ajuste o `destination` da primeira regra no `render.yaml`.

A API gratuita dorme depois de 15 minutos sem uso, e a primeira chamada demora cerca de um minuto; o site estático não dorme.

## Busca de CEP

No cadastro de empresa, o CEP completo é consultado no [ViaCEP](https://viacep.com.br), direto do navegador, para preencher logradouro, bairro, cidade e UF. Só o CEP é enviado, sem o token da sessão. Se o serviço falhar ou o CEP não existir, o endereço é preenchido à mão.

## Sessão

O token fica no `sessionStorage` e vale 60 minutos. Como a API não tem refresh token, depois disso é preciso entrar de novo.

## Limitações atuais (dependem da API)

- Não há busca de cliente por nome. No novo agendamento, a busca por nome cobre os primeiros 500 clientes.
- Não há remarcação: cancele e crie outro agendamento.
- Empresa e profissional não podem ser editados.
- Não há troca nem recuperação de senha.
- Não há consulta de horários livres: um horário ocupado é recusado ao salvar.
- Não há painéis nem relatórios.
- "Pedido" é o pedido de horário para um serviço: não há carrinho, produtos nem entrega.
- Sinal, cancelamento e encaixe são gravados, mas ainda não têm efeito.
- Pedidos e agendamentos só trazem o id do cliente; cada nome é buscado à parte, o que conta no limite de 100 requisições por minuto.
- O app do cliente final ficou fora desta versão: faltam endpoints para listar estabelecimentos, ver horários livres e cancelar agendamentos.
