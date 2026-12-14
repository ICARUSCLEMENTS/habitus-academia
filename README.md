# Habitus Academia

Sistema web de gerenciamento de academia, com uma experiência para **alunos** e outra para **professores**, nas versões **celular** e **computador**. Foi feito a partir do protótipo [Projeto-academia](https://github.com/pedro-anastacio597/Projeto-academia), que serviu de referência para telas, regras de negócio e identidade visual (preto, amarelo e branco, com as fontes Bebas Neue e Barlow). O protótipo original não foi alterado.

Este repositório contém **somente o frontend**. Enquanto o backend FastAPI não existe, um **banco temporário no navegador** (localStorage) responde às mesmas rotas que a API real vai expor. Para trocar para a API real, basta mudar uma variável de ambiente (veja [Integração com o FastAPI](#integração-com-o-fastapi)).

> ⚠️ **A autenticação atual é simulada.** O "token" e o "hash" de senha existem só para imitar o fluxo real. Os dados ficam no navegador e podem ser lidos e alterados por qualquer pessoa com acesso a ele. **Não use em produção nem com dados reais.** A segurança de verdade (hash forte, JWT assinado, expiração, HTTPS, autorização no servidor) é papel do backend.

---

## Sumário

1. [Funcionalidades](#funcionalidades)
2. [Tecnologias](#tecnologias)
3. [Requisitos](#requisitos)
4. [Instalação e execução](#instalação-e-execução)
5. [Comandos](#comandos)
6. [Contas de demonstração](#contas-de-demonstração)
7. [Estrutura de pastas](#estrutura-de-pastas)
8. [Arquitetura](#arquitetura)
9. [Persistência temporária](#persistência-temporária)
10. [Integração com o FastAPI](#integração-com-o-fastapi)
11. [Celular x computador](#celular-x-computador)
12. [Acessibilidade e UX](#acessibilidade-e-ux)
13. [Regras de negócio](#regras-de-negócio)
14. [O que depende do backend](#o-que-depende-do-backend)

---

## Funcionalidades

### Área pública
- **Boas-vindas** com chamada para entrar ou criar conta.
- **Login** por e-mail ou nome de usuário, com mensagens de erro claras e retorno à página que a pessoa tentava abrir.
- **Cadastro em 3 etapas:**
  1. Dados pessoais, com sugestão automática de nome de usuário e máscara de telefone.
  2. Senha, com medidor de força e confirmação.
  3. Escolha do plano, com resumo de valores e vencimento.

### Aluno
| Tela | O que faz |
|---|---|
| **Início** | Saudação e treino do dia (ou próximo treino em dia de descanso). Mostra dias seguidos, treinos na semana e no mês, a semana com os treinos feitos, alerta de plano vencendo ou vencido e recados dos professores com curtidas. |
| **Treinos** | Treinos agrupados por tipo, com destaque para o de hoje, os personalizados e um treino em andamento. |
| **Execução do treino** | Mostra os detalhes de cada exercício (imagem, dicas, equipamentos). Durante o treino a pessoa marca cada série, e o descanso é cronometrado automaticamente, com aviso e vibração. Bi-sets não têm descanso entre os pares. Exibe tempo, progresso e volume em kg. O treino em andamento sobrevive a um recarregamento da página. Ao finalizar aparece um resumo, e um treino incompleto pede confirmação. O treino fica bloqueado se o plano estiver vencido. |
| **Meu plano** | Situação do plano com barra de progresso, benefícios e troca de plano. |
| **Detalhes e renovação** | Dados financeiros, histórico de matrículas, renovação e cancelamento, ambos com confirmação. |
| **Avaliações** | Lista com variação em relação à avaliação anterior, e detalhe com composição corporal, medidas, objetivo e observações. |
| **Histórico** | Totais do período (30 dias, 90 dias ou tudo). No celular aparece uma lista por mês; no computador, uma tabela. |

### Professor
| Tela | O que faz |
|---|---|
| **Painel** | Indicadores e gráfico de frequência da semana. Lista planos vencendo ou vencidos e alunos sem treinar há 7 dias ou mais. |
| **Alunos** | Busca e filtros (ativos, vencendo, vencidos, cancelados, inativos, meus), guardados na URL. No celular aparecem cartões; no computador, uma tabela. |
| **Ficha do aluno** | Quatro abas: **Dados** (frequência, histórico, contato), **Treinos** (acesso ao editor, registro de alterações, agenda semanal editável), **Avaliação** (criar, editar e excluir, com validação) e **Contrato**. Tem o botão "Assumir acompanhamento". |
| **Editor de treino** | Ajusta séries, repetições, carga por série e descanso. Permite reordenar, montar bi-sets, trocar, adicionar e remover exercícios e restaurar o padrão da academia. Avisa antes de sair com alterações não salvas. |
| **Exercícios** | Catálogo com busca e filtro por grupo muscular. Permite criar e editar com imagem da galeria ou foto enviada (reduzida no navegador) e equipamentos. Não deixa excluir um exercício que está em uso. |
| **Recados** | Publica frases motivacionais, que aparecem no Início dos alunos, e exclui recados. |

### Comum
- **Meu perfil:** editar dados pessoais e o turno (professor), e trocar a senha.
- **Restaurar dados de demonstração:** volta o banco temporário ao estado inicial.
- **Página 404** e confirmação ao **sair da conta**.

---

## Tecnologias

| Uso | Tecnologia |
|---|---|
| Interface | React 19 (JavaScript) |
| Build e servidor de desenvolvimento | Vite 8 |
| Rotas | React Router 7 |
| HTTP | Axios (com interceptores e um adaptador de mock) |
| Estilos | CSS Modules e variáveis CSS (design tokens) |
| Ícones | lucide-react |
| Fontes | @fontsource/bebas-neue e @fontsource/barlow (sem depender de CDN) |
| Testes | Vitest com jsdom |
| Qualidade | ESLint (regras de hooks do React) |

Não há biblioteca de estado global nem de componentes. Cache de requisições, formulários e diálogos são hooks e componentes próprios e pequenos, em `src/hooks` e `src/components/ui`.

---

## Requisitos

- **Node.js 20.19+** (ou 22.12+), exigido pelo Vite 8
- **npm 10+**
- Um navegador atual (Chrome, Edge, Firefox ou Safari)

---

## Instalação e execução

```bash
# 1. Entre na pasta do projeto
cd habitus-academia

# 2. Instale as dependências
npm install

# 3. Crie o arquivo de ambiente (os valores padrão já usam o banco temporário)
cp .env.example .env        # no Windows PowerShell: Copy-Item .env.example .env

# 4. Rode em modo de desenvolvimento
npm run dev
```

Abra **http://localhost:5173**. Para testar no celular na mesma rede Wi-Fi, use o endereço "Network" que o Vite mostra no terminal (o servidor já sobe com `host: true`).

### Variáveis de ambiente (`.env`)

| Variável | Padrão | Descrição |
|---|---|---|
| `VITE_USE_MOCK` | `true` | `true` usa o banco temporário no navegador; `false` envia as requisições para a API real. |
| `VITE_API_URL` | `http://localhost:8000/api/v1` | URL base da API FastAPI. |
| `VITE_MOCK_LATENCY` | `350` | Atraso simulado (ms) do mock, para exibir os estados de carregamento. |
| `VITE_API_TIMEOUT` | `15000` | Tempo limite das requisições (ms). |

Todas as variáveis são lidas em um único lugar: `src/config/env.js`.

---

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento com recarga automática |
| `npm run build` | Gera a versão de produção em `dist/` |
| `npm run preview` | Serve a pasta `dist/` localmente para conferência |
| `npm run lint` | Analisa o código com ESLint |
| `npm test` | Roda os testes (regras de negócio e API simulada) |

> **Publicação:** o app usa `BrowserRouter`, então o servidor precisa devolver `index.html` para qualquer rota (fallback de SPA). Em Nginx: `try_files $uri /index.html;`.

---

## Contas de demonstração

Disponíveis no modo mock. A tela de login tem botões de acesso rápido para elas.

| Perfil | Login | Senha |
|---|---|---|
| Aluna | `maria@habitus.com` ou `maria.nogueira` | `123456` |
| Professor | `prof@habitus.com` ou `tiberio.costa` | `123456` |

Os demais alunos do seed (Ana, Bruno, Carla, Diego e Lucas) usam a mesma senha. Eles cobrem os casos de plano ativo, vencendo, vencido, cancelado e aluno inativo. As datas do seed são **relativas ao dia de hoje**, então os cenários continuam válidos em qualquer data.

---

## Estrutura de pastas

```
habitus-academia/
├── .env.example            # modelo das variáveis de ambiente
├── index.html
├── vite.config.js          # alias "@" → src, configuração dos testes
├── public/                 # favicon
└── src/
    ├── main.jsx            # ponto de entrada
    ├── App.jsx             # provedores (Toast, Auth, Router)
    ├── config/env.js       # configuração centralizada (única leitura de import.meta.env)
    │
    ├── api/                # ── camada HTTP ──
    │   ├── httpClient.js   # instância Axios: baseURL, token Bearer, camelCase ⇄ snake_case, erros
    │   ├── apiError.js     # ApiError padronizado (status, message, fieldErrors, code)
    │   ├── caseConverter.js
    │   ├── tokenStorage.js
    │   └── mock/           # ── banco temporário (substituível pela API real) ──
    │       ├── mockAdapter.js   # adaptador Axios que intercepta as requisições
    │       ├── router.js        # registro de rotas com :parâmetros
    │       ├── database.js      # leitura e gravação no localStorage, transações, reset
    │       ├── seed.js          # dados iniciais
    │       └── handlers/        # uma "rota FastAPI" simulada por módulo
    │
    ├── services/           # um serviço por módulo (auth, aluno, plano, treino, avaliação…)
    ├── domain/             # regras de negócio puras (datas, planos, treinos, validações)
    ├── hooks/              # useQuery, useMutation, useForm, useDevice, useFocusTrap…
    ├── contexts/           # AuthContext (sessão do usuário)
    ├── features/           # lógica de recursos (sessão de treino, curtidas otimistas)
    ├── routes/             # rotas, guardas por perfil, itens de navegação
    ├── layouts/            # AuthLayout, AppLayout (menu lateral, barra inferior), Page
    ├── components/
    │   ├── ui/             # biblioteca de componentes (Button, Field, Dialog, Tabs, Toast…)
    │   ├── forms/          # FormField (liga o useForm aos campos)
    │   ├── domain/         # componentes de negócio (WorkoutCard, PostCard, EvaluationView…)
    │   ├── feedback/       # carregamentos de tela
    │   └── brand/          # logotipo Habitus
    ├── pages/
    │   ├── public/         # Boas-vindas, Login, Cadastro
    │   ├── student/        # Início, Treinos, Execução, Plano, Avaliações, Histórico
    │   ├── trainer/        # Painel, Alunos, Ficha (abas), Editor de treino, Exercícios, Recados
    │   └── shared/         # Perfil, 404
    ├── styles/             # tokens, estilos globais, animações, utilitários de layout
    ├── assets/             # imagens dos exercícios e de fundo
    ├── utils/              # cn (classes), redimensionamento de imagem
    └── tests/              # testes Vitest
```

---

## Arquitetura

```
Página ──► service (ex.: workoutService) ──► httpClient (Axios)
                                               │
                                ┌──────────────┴──────────────┐
                     VITE_USE_MOCK=true             VITE_USE_MOCK=false
                                │                              │
                    mockAdapter → handlers           FastAPI (VITE_API_URL)
                    → localStorage
```

- **Componentes nunca acessam dados diretamente.** Eles chamam `services/*`, que chamam o `httpClient`. Nenhum dado fictício fica espalhado pela interface: tudo vem do seed, pela mesma interface HTTP.
- **Contrato da API em `snake_case`, código em `camelCase`.** Os interceptores convertem nos dois sentidos, então o backend Python pode usar nomes idiomáticos.
- **Erros padronizados.** Toda falha vira um `ApiError` com `status`, `message` (em português, pronta para exibir), `fieldErrors` (por campo, para os formulários) e `code`. O `401` dispara o encerramento da sessão.
- **Cache de dados.** `useQuery(chave, buscador)` guarda as respostas em memória. As mutações invalidam chaves por prefixo (por exemplo, `"aluno:"`), e as telas recarregam sozinhas.

---

## Persistência temporária

- Todo o banco fica em **uma chave do localStorage**: `habitus.db.v1`. Ele é criado a partir de `src/api/mock/seed.js` no primeiro acesso.
- Cada requisição roda como uma **transação**: o handler trabalha numa cópia, e a cópia só é gravada se não houver erro. Requisições de leitura não gravam nada.
- Também ficam no navegador:
  - `habitus.token`: a sessão simulada.
  - `habitus.workout-session`: o treino em andamento, para não se perder ao recarregar.
  - `habitus.sidebar-collapsed`: a preferência do menu lateral.
- **Para recomeçar do zero**, use *Meu perfil → Restaurar dados de demonstração* ou apague as chaves `habitus.*` no DevTools (Application → Local Storage).
- Os dados ficam **só neste navegador**: não são compartilhados entre dispositivos nem entre aluno e professor em máquinas diferentes.

---

## Integração com o FastAPI

### 1. Desligar o mock

```env
VITE_USE_MOCK=false
VITE_API_URL=https://api.suaacademia.com.br/api/v1
```

Nenhum componente precisa mudar. Para remover o mock por completo, apague `src/api/mock/` e o trecho que o registra em `src/api/httpClient.js`.

### 2. Convenções que o backend deve seguir

| Item | Contrato esperado |
|---|---|
| Formato | JSON, campos em `snake_case` (ex.: `data_vencimento`, `nome_usuario`) |
| Autenticação | `POST /auth/login` → `{ "access_token", "token_type": "bearer", "usuario": {...} }`. As demais rotas recebem `Authorization: Bearer <token>`. |
| Perfis | `usuario.perfil` é `"aluno"` ou `"professor"`. O backend deve **autorizar** cada rota pelo perfil e pelo dono do recurso. |
| Erro simples | `{ "detail": "Mensagem em português" }`, que é exibida diretamente |
| Erro de validação | o padrão do FastAPI `422 { "detail": [{ "loc": ["body", "email"], "msg": "..." }] }`. O frontend associa cada erro ao campo `email` do formulário. |
| Sessão expirada | `401`: o frontend apaga o token e volta ao login |
| Conflito | `409` (ex.: excluir um exercício em uso). E-mail ou usuário já cadastrado volta como erro de validação `422` no campo correspondente. |
| Datas | ISO 8601 (`2026-12-14` ou `2026-12-14T07:15:00Z`) |

Para CORS, libere a origem do frontend no FastAPI (`CORSMiddleware`, com `allow_origins=["http://localhost:5173", ...]`).

### 3. Rotas implementadas pelo mock (o contrato a reproduzir)

Os formatos exatos de entrada e saída estão em `src/api/mock/handlers/*.js`, uma referência executável. Cada handler valida a entrada e devolve os mesmos códigos de erro que a API deve devolver.

| Módulo | Método e rota |
|---|---|
| **Autenticação** | `POST /auth/login` · `POST /auth/registro` · `GET /auth/me` · `POST /auth/logout` · `PUT /auth/perfil` · `PUT /auth/senha` |
| **Planos e matrícula** | `GET /planos` *(pública)* · `GET /alunos/{id}/matricula` · `POST /alunos/{id}/matricula/alterar-plano` · `POST /alunos/{id}/matricula/renovar` · `POST /alunos/{id}/matricula/cancelar` |
| **Alunos e professores** | `GET /alunos` · `GET /alunos/{id}` · `POST /alunos/{id}/acompanhamento` · `GET /professores` · `GET /professores/{id}` · `GET /professor/painel` |
| **Treinos** | `GET /treinos` · `GET /alunos/{id}/treinos` · `GET` / `PUT` / `DELETE /alunos/{id}/treinos/{treino_id}` · `GET /alunos/{id}/alteracoes` · `PUT` / `DELETE /alunos/{id}/agenda` |
| **Histórico** | `GET /alunos/{id}/historico` · `POST /alunos/{id}/historico` |
| **Avaliações** | `GET` / `POST /alunos/{id}/avaliacoes` · `GET` / `PUT` / `DELETE /avaliacoes/{id}` |
| **Exercícios** | `GET /equipamentos` · `GET` / `POST /exercicios` · `PUT` / `DELETE /exercicios/{id}` |
| **Recados** | `GET` / `POST /posts` · `DELETE /posts/{id}` · `POST /posts/{id}/curtida` |

Sugestão de ordem para construir o backend: auth → planos/matrícula → alunos → treinos/histórico → avaliações → exercícios → recados. Com `VITE_USE_MOCK=false`, cada tela passa a funcionar à medida que a rota dela existir.

---

## Celular x computador

O layout é escolhido pelo hook `useDevice` (`src/hooks/useDevice.js`). Ele combina **largura e altura da janela, orientação, toque (`pointer: coarse`) e hover**, e não usa só o User-Agent. Também reage a redimensionamento e rotação.

| Faixa | Experiência |
|---|---|
| **Celular** (< 768 px) | Cabeçalho compacto, **barra de navegação inferior** ao alcance do polegar, menu lateral em gaveta, rodapés de ação fixos, cartões em vez de tabelas |
| **Tablet** (768–1023 px) | Menu lateral recolhido em ícones, que podem ser expandidos |
| **Computador** (≥ 1024 px) | Menu lateral completo, tabelas, colunas laterais (≥ 1100 px) e colunas extras nas tabelas largas |

Não há moldura de celular: a interface ocupa a tela real do dispositivo.

---

## Acessibilidade e UX

- **WCAG:**
  - HTML semântico: `header`, `nav`, `main`, tabelas com `scope`, listas.
  - Todo campo tem `label` associado; erros ficam ligados ao campo por `aria-describedby`.
  - Abas, listas de seleção e diálogos seguem os padrões ARIA.
  - Contraste AA no tema escuro e foco visível em todos os controles.
  - Navegação completa por teclado, com foco preso dentro dos diálogos, `Esc` para fechar e o foco devolvido ao elemento de origem.
  - Link "Pular para o conteúdo".
  - Avisos dinâmicos (toasts e erros) anunciados por `aria-live`.
- **Movimento:** as animações explicam mudanças de estado (entrada de telas, passos do cadastro, curtidas, cronômetro, barras do gráfico). Todas são desligadas com `prefers-reduced-motion`.
- **Formulários:**
  - Validação no envio e ao sair do campo, mensagem específica por campo e foco no primeiro erro.
  - Campos obrigatórios marcados com `*`.
  - Botões travados durante o envio, o que evita envio duplicado.
  - Toast de sucesso ou falha e confirmação antes de ações destrutivas.
- **Leis de UX:**
  - **Fitts:** alvos de no mínimo 44 px, ações principais na base da tela no celular.
  - **Hick:** filtros em chips e uma ação principal por tela.
  - **Jakob:** padrões familiares de apps de academia e de painéis.
  - **Gestalt:** agrupamento em cartões e proximidade.
  - **Nielsen:** status sempre visível (carregamentos com *skeleton*), desfazer e descartar, prevenção de erros e linguagem do usuário.

---

## Regras de negócio

Ficam em `src/domain`, são reaproveitadas pelo mock e cobertas pelos testes.

- **Plano vencendo:** faltam 10 dias ou menos. **Aluno inativo:** 7 dias ou mais sem treinar.
- **Plano cancelado** continua válido até a data de vencimento. Depois dela, o aluno não consegue iniciar treinos.
- **Troca de plano:** o período atual é encerrado e o novo começa hoje.
- **Renovação:** se o plano ainda está ativo, o novo período é somado ao fim do atual; se já venceu, começa hoje.
- **Cancelamento:** só para planos ativos.
- **Bi-set:** apenas entre exercícios vizinhos, e sem descanso entre os dois.
- **Treino personalizado** pelo professor substitui o padrão da academia só para aquele aluno e pode ser restaurado. Toda alteração fica registrada com autor e data.

---

## O que depende do backend

Estes itens **funcionam só de forma simulada** e precisam do FastAPI para valer de verdade:

| Item | Situação atual | O que o backend precisa fazer |
|---|---|---|
| **Autenticação e segurança** | Token e hash simulados no navegador | Hash forte (bcrypt/argon2), JWT assinado com expiração, HTTPS e autorização por perfil em cada rota |
| **Dados compartilhados** | Cada navegador tem seu próprio banco | Banco de dados central (ex.: PostgreSQL), para o professor ver em tempo real o que o aluno registra em outro aparelho |
| **Pagamentos** | Planos são "pagos na recepção" (sem cobrança) | Integração com meio de pagamento ou baixa manual pela recepção |
| **Upload de imagens** | Fotos de exercícios reduzidas e guardadas como dataURL no localStorage | Armazenamento de arquivos (S3 ou disco) e URL pública |
| **Vídeos dos exercícios** | Aviso "Vídeo de demonstração indisponível" | Hospedagem ou links dos vídeos (`video_url`) |
| **Recuperação de senha e verificação de e-mail** | Não existem | Envio de e-mail com token |
| **Cadastro de professores e administração** | Professores vêm do seed | Gestão de equipe pela administração |
| **Notificações** (vencimento, novo treino) | Avisos só dentro do app | E-mail ou push |
