# De onde vem cada cadastro: o que o PostHog mostra e o que não mostra

Para quem monta os painéis de marketing. Vale para os links que o painel de admin gera para
prospectos de fora do X (`/admin/partners/queue`, botão "Gerar link").

## O link

```
https://redzoneboss.com/?ref=<ref>&utm_source=<ref>&utm_medium=<canal>&utm_campaign=prospeccao
```

- `ref` é a chave do prospecto (letras minúsculas, números e hífen, de 2 a 40 caracteres).
- `utm_source` repete o `ref`, porque o PostHog lê `utm_*` e não lê `ref`.
- `utm_medium` é o canal do prospecto (`reddit`, `discord`, `forum`, `x` e assim por diante).
- `utm_campaign` é sempre `prospeccao`.

O link abre a home do site, a única página que guarda a campanha para o formulário da lista de
espera. `/play` e `/ranking` não guardam.

## Qual evento leva a origem

| Evento ou propriedade                                               | Leva a origem?                                                                                                                                | Situação                                  |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `$pageview`, `$current_url`                                         | Sim: o endereço inteiro, com `?ref=` e `utm_*`                                                                                                | Confirmado no código                      |
| `$pageview`, `utm_source`, `utm_medium`, `utm_campaign`             | Sim: o `ref`, o canal e `prospeccao`. O nome é `utm_source`, sem `$`                                                                          | Confirmado no código; conferir no PostHog |
| `$pageview`, `$session_entry_utm_source` (e `_medium`, `_campaign`) | Sim: valores da primeira página da sessão, para a sessão toda                                                                                 | Confirmado no código; conferir no PostHog |
| Pessoa, `$initial_utm_source`                                       | Sim, só para quem tem conta; visitante que nunca se cadastra não tem                                                                          | Confirmado no código                      |
| `newsletter_signup`                                                 | **Não.** Envia `email`, `name`, `language` e `timestamp`                                                                                      | Confirmado no código                      |
| `account_created`                                                   | `utm_source` (o `ref`, quando o link tem), `utm_medium`, `utm_campaign` e `referrer_domain`, só enquanto `ACCOUNT_ORIGIN_ENABLED` está ligado | Confirmado no código; desligado hoje      |
| `link_clicked`                                                      | **Não.** Envia `from_page`, `to_page`, `link_url`, `link_target` e `link_text`                                                                | Confirmado no código                      |

`ref` não é parâmetro de campanha do PostHog: a lista `CAMPAIGN_PARAMS` do `posthog-js` (1.320.0)
não tem `ref`, e o `custom_campaign_params` do site é vazio. Só o `$current_url` carrega o `ref`.

Nome para evitar: `$utm_source`. A propriedade do evento é `utm_source`, sem `$`.

## O que montar, e o limite

- **Visitas por prospecto**: `$pageview` quebrado por `utm_source` (ou por
  `$session_entry_utm_source`, para a primeira página da sessão), filtrado por
  `utm_campaign = prospeccao`. Isso conta visitas, não cadastros.
- **Cadastros por prospecto**: não estão no PostHog. O painel `Cadastros por link`
  (`/admin/partners/links`) conta no banco, porque o `newsletter_signup` não leva a origem.
- **Contas por origem**, quando o interruptor `ACCOUNT_ORIGIN_ENABLED` for ligado: `account_created`
  quebrado por `utm_source` (gráfico `accounts_by_stored_source` do funil de retenção).

## Pendente de aprovação do dono (não construído, não alterado)

1. **A origem no `newsletter_signup` do navegador.** Acrescentar `source`, `utm_medium` e
   `utm_campaign` mexe no formulário da lista de espera e manda a origem ao PostHog, o que a política
   de privacidade não diz. Seriam um conjunto de propriedades em `eventProperties.ts`, uma chamada e
   um gráfico, depois da aprovação do dono e do texto da política.
2. **Texto da política** para três pontos que ela não cobre: os dados dos prospectos que o dono
   encontrou (`partner_prospects`), a origem enviada ao PostHog e por quanto tempo a origem de um
   cadastro fica guardada depois que a pessoa sai da lista.

A política (atualizada em 25 de outubro de 2026) já nomeia a origem de um cadastro, a finalidade
("Saber de onde vêm os cadastros, para medir parceiros e campanhas") e a base (consentimento, LGPD
art. 7º, I). O painel só lê e conta o que já está guardado, então não exige mudança nela.

## Conferência no PostHog (do Marketing)

Uma máquina de desenvolvimento não alcança o projeto real, então isto é com o dono ou o Marketing:

1. Abra uma janela anônima e visite um link gerado.
2. Em Activity do PostHog, abra o `$pageview` dessa visita.
3. Confirme `utm_source` (o `ref` do prospecto), `utm_medium`, `utm_campaign = prospeccao` e
   `$session_entry_utm_source`.
