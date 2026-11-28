# Como participar do chá do Estêvão

## Percurso do convidado

```mermaid
flowchart TD
    Inicio[Abrir convite] --> Entrada{Entrar ou criar perfil?}
    Entrada --> Google[Google]
    Entrada --> WhatsApp[WhatsApp]
    Google --> Reconhece{Perfil existente?}
    WhatsApp --> Reconhece
    Reconhece -->|Sim| Perfil[Perfil]
    Reconhece -->|Não| Dados[Nome, vínculo e WhatsApp obrigatório]
    Dados --> Origem{Origem do convite?}
    Origem -->|Principal| Presentes[Escolher fralda e mimo opcional]
    Origem -->|Familiar| Pular[Pular presentes]
    Presentes --> Recado[Recado opcional]
    Recado --> Confirmar[Confirmar participação]
    Pular --> Confirmar
    Confirmar --> Personagem[Personagem]
    Personagem --> Jardim[Jardim compartilhado]
    Jardim --> Perfil
    Perfil --> Editar[Editar dados, personagem e cadeira]
    Publico[Acesso público] --> Jardim
    Admin[Painel administrativo] --> Lista[Catálogo e convidados]
```


## Entradas, retornos e exceções

### Fluxos essenciais

Todos os cadastros usam a mesma tela de entrada e seguem para o mesmo perfil. A diferença entre convite principal e acompanhante familiar é apenas a etapa de presentes.

| Caminho | Passo a passo | Resultado |
| --- | --- | --- |
| Entrar com Google | Abrir convite → Entrar → Google → reconhecer participação → abrir perfil | Perfil com nome, WhatsApp, vínculo, recado, personagem, cadeira e, quando houver, presentes. |
| Entrar com WhatsApp | Abrir convite → Entrar → informar o WhatsApp cadastrado → abrir perfil | Mesmo perfil persistente usado pelo login Google. |
| Criar pelo convite principal | Abrir convite → Criar participação → escolher Google ou WhatsApp → nome, vínculo e WhatsApp obrigatório → escolher fralda, mimo opcional e recado → confirmar → personagem → jardim | Perfil persistente; presentes aparecem no perfil. |
| Criar pelo convite familiar | Abrir link familiar → Criar participação → escolher Google ou WhatsApp → nome, vínculo e WhatsApp obrigatório → pular presentes e recado → confirmar → personagem → jardim | Perfil persistente vinculado ao patrocinador. A seção de presentes não aparece no perfil. |
| Conta já existente | Escolher Google ou WhatsApp → identificar participação existente → abrir perfil | Não cria uma segunda participação. |
| WhatsApp já usado em outra participação | Tentar criar participação com esse número | O cadastro é recusado e orienta a entrar no perfil existente. Cada número identifica uma participação. |
| Jardim público | Abrir `/jardim` sem sessão → explorar mapa e convidados | Somente visualização. Para editar, entrar por Google ou WhatsApp. |
| Painel administrativo | Abrir `/familia` → senha → editar catálogo, link opcional de sugestão e convidados | Ações administrativas ficam separadas dos perfis dos convidados. |
| Estoque mudou durante cadastro | Confirmar presentes → servidor valida estoque na transação | Se indisponível, retorna ao formulário para escolher outra opção. |
| Convite familiar inválido | Abrir link expirado ou patrocinador removido → confirmar | API recusa o cadastro do acompanhante. |
| Demonstração | Abrir com `NEXT_PUBLIC_DEMO_MODE=true` | Dados de demonstração não representam persistência no banco nem login Google real. |

#### Regra de convergência

1. Google e WhatsApp identificam o mesmo perfil e levam ao mesmo lugar.
2. Todo cadastro exige nome, vínculo e WhatsApp.
3. Convite principal escolhe presentes. Convite familiar pula essa etapa.
4. Ambos seguem para personagem, jardim e perfil.
5. O perfil de acompanhante não exibe seção de presente.

### Exceções essenciais

- Se o WhatsApp já estiver associado a outra participação, entrar no perfil existente em vez de criar duplicata.
- Se o estoque mudar antes da confirmação, escolher outro item.
- Se o link familiar for inválido ou o patrocinador tiver sido removido, a API recusa o novo acompanhante.
- O jardim aberto publicamente permite visualizar convidados. Para editar, entrar no perfil.
- O painel `/familia` é administrativo e separado do perfil do convidado.

## Arquitetura

```mermaid
flowchart LR
    subgraph Browser[Navegador]
      UI[Carta, entrada, formulário, personagem, jardim e área da família]
      Store[Cookie opaco de sessão Google]
      SDK[Botão Google Identity Services]
      Demo[Adaptador de demonstração]
      UI <--> Store
      UI --> SDK
      UI -. modo demo .-> Demo
    end
    Google[Google Identity]
    SDK <--> Google
    subgraph Vercel[Vercel · Next.js App Router]
      Auth[POST /api/auth/google]
      Avail[GET /api/availability]
      Reg[GET, POST e DELETE /api/participations]
      Session[GET e DELETE /api/auth/session]
    Seat[POST /api/seats]
    end
    SDK -->|Token via navegador| Auth
    Auth -->|Verificação de assinatura, validade e audiência| Google
    UI --> Avail
    UI --> Reg
    UI --> Session
    Session --> DB
    UI --> Seat
    DB[(Neon Postgres · participations)]
    Auth -->|Recupera participação da conta| DB
    Avail -->|Conta reservas| DB
    Reg -->|Cadastro, vínculo, consulta e exclusão| DB
    Seat -->|Avatar e cadeira| DB
```

O servidor verifica a identidade Google e associa a conta ao campo único `google_owner` da participação. As sessões ficam em `garden_sessions`. O navegador recebe um cookie HttpOnly que identifica a sessão. Sem conta, o navegador transporta uma credencial temporária apenas em memória durante a primeira visita. O servidor autoriza a criação do personagem e a primeira cadeira, e pode vincular essa mesma linha a uma conta Google após a confirmação. A administração continua protegida pela senha da família.

O vínculo familiar fica na coluna `sponsor_id`. O cadastro valida a prova do convite, serializa as reservas e confere o estoque em uma transação. O banco impede que duas pessoas ocupem a mesma cadeira. O jardim público recebe nome, recado, avatar e lugar. Contato, parentesco e presentes são consultados pela área da família com senha.

### Ativação do Google

Configure um cliente OAuth do tipo **Aplicativo da Web** no Google Cloud e autorize a origem JavaScript `https://char-fralda.vercel.app`. Para desenvolvimento, autorize também a origem local usada. Configure o ID público em `NEXT_PUBLIC_GOOGLE_CLIENT_ID` e mantenha uma chave aleatória estável de pelo menos 32 caracteres em `GOOGLE_PARTICIPATION_KEY` no servidor. Faça novo build após configurar o ID público. Alterar a chave muda a identificação das participações Google e exige uma estratégia de migração. [Configuração oficial do Google](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)
