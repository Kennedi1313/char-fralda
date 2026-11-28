<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Navegação e formulários

- Antes de criar ou alterar fluxos de interface, leia esta seção.
- Ao clicar em botões de entrada, cadastro ou edição, mantenha a pessoa na tela atual. Prefira modal ou etapas dentro da tela, conforme a tarefa.
- Evite abrir novas páginas/sessões para ações iniciadas por botão, pois isso quebra a continuidade visual. Use navegação de página apenas quando for essencial ao fluxo ou quando o usuário pedir explicitamente.
