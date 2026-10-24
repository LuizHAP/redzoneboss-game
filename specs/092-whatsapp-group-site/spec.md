# Feature Specification: The Site Invites Everyone Into the WhatsApp Group

**Linear**: RED-92 (https://linear.app/redzonegame/issue/RED-92/grupo-do-whatsapp-em-destaque-no-site-para-todos-entrarem)

**Feature Branch**: `lpansarini/red-92-grupo-do-whatsapp-em-destaque-no-site-para-todos-entrarem`

**Created**: 2026-10-24

**Status**: Implemented

**Input**: The owner, in chat on 2026-10-24: the Redzone Boss main WhatsApp group should show on the
site so everyone can join. The owner confirmed the address already set in Vercel
(`chat.whatsapp.com/…`) is that group.

## Original Issue

**RED-92: Grupo do WhatsApp em destaque no site, para todos entrarem**

Team RedzoneGame · no project · no milestone · label Feature · priority Medium · created 2026-10-24 ·
no comments.

> Pedido do dono em 2026-10-24: o grupo principal do Redzone Boss no WhatsApp deve aparecer no site,
> para qualquer visitante entrar.
>
> ## Hoje
>
> - O link vem de `NEXT_PUBLIC_WHATSAPP_CHANNEL_URL` (definido na Vercel em produção) e já é o
>   convite de um grupo (`chat.whatsapp.com/…`), mas o site o chama de "Canal no WhatsApp".
> - Ele aparece só como um link pequeno no rodapé (`CommunityLinks` em `components/footer`) e na
>   tela de sucesso do cadastro (`signupSuccess`).
> - A seção "Junte-se" (`components/communitySection`) da landing mostra só o email e o Instagram.
>
> ## O que entra
>
> - Um botão "Entrar no grupo do WhatsApp" em destaque na seção da comunidade da landing, ao lado do
>   email e do Instagram, abrindo o convite em outra aba.
> - Trocar "Canal no WhatsApp" por "Grupo no WhatsApp" no rodapé e no sucesso do cadastro.
> - Renomear a variável para `NEXT_PUBLIC_WHATSAPP_GROUP_URL` (com `.env.example` e a Vercel), ou
>   manter o nome e só mudar o texto (decisão na spec).
> - Sem a variável, nada de WhatsApp aparece, como hoje.
>
> ## Pronto quando
>
> - A landing mostra o botão do grupo com o link da variável, e sem a variável não mostra (teste).
> - Rodapé e sucesso do cadastro dizem "Grupo no WhatsApp" (teste).

## Requirements

- **FR-001**: The landing's community section MUST lead with an "Entrar no grupo do WhatsApp" button
  opening the group's invite in a new tab, when the address is set; the email then becomes an
  outline button, so the section keeps one primary action.
- **FR-002**: Without the address the section MUST show no WhatsApp button, and the email stays the
  primary button.
- **FR-003**: The footer and the sign-up success MUST call the link "Grupo no WhatsApp".

## Decisions

- **The variable keeps its name** (`NEXT_PUBLIC_WHATSAPP_CHANNEL_URL`): renaming it would need a
  Vercel settings change for no visible gain. `lib/constants.ts` exposes it as `WHATSAPP_GROUP_URL`.
- The click goes through `WrapperLink`, so it is counted like the site's other outbound links.

## Tasks

- [x] T001 `WHATSAPP_GROUP_URL` and the "Grupo no WhatsApp" label in `lib/constants.ts`, with a test
- [x] T002 The button in `components/communitySection`, copy `joWhatsapp`, with tests for both states
- [x] T003 Revert proofs, full suites, static render at 1440 and 390 px
