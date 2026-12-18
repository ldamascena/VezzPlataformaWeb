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

## Publicação

A API **não tem CORS**. O proxy do Vite resolve só em desenvolvimento. Em produção, escolha um:

- servir `dist/` e a API na mesma origem, com um proxy reverso encaminhando `/api`;
- ou adicionar CORS na API.

Nos dois casos o servidor precisa devolver `index.html` para as rotas do frontend (`/agenda`, `/clientes`...).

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
