# Redzone Boss - Website

Landing page do Redzone Boss (redzoneboss.com), em Next.js, com detecção de idioma (português ou
inglês), tema claro e escuro e o formulário de cadastro da newsletter, que grava em
`newsletter_signups` no Supabase.

## Como executar

Na raiz do repositório, com o Supabase local rodando e `NEXT_PUBLIC_SUPABASE_URL` e
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` em `.env.development.local` (veja `.env.example`):

```bash
yarn dev:website   # http://localhost:3000
```

Em desenvolvimento o site se recusa a subir se essas variáveis apontarem para fora desta máquina.

## Publicação

A Vercel publica o site a partir deste repositório, com Root Directory `packages/website`; os
passos estão no README da raiz, na seção Website. A documentação do projeto está em `docs/`.
