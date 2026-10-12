# Plano de lançamento

Plano de divulgação do Redzone Boss para as 6 semanas de 19/out a 29/nov de 2026, montado na RED-56
a partir do research de 10/10/2026 (`specs/056-launch-marketing/research-2026-10-10.md`). Os posts
estão em `X_POSTS.md` e a abordagem de parceiros em `PARTNER_OUTREACH.md`.

## Funil

```text
X (clipes, diário de dev, conversa no domingo)   Parceiros (posts, podcasts, fan pages)
                      \                         /
         redzoneboss.com (com ref do parceiro ou UTM)
                      |
        Lista de email (cadastro no site)  ->  Canal do WhatsApp (avisos)
                      |
        Convite para o teste fechado (ondas)  ->  Discord (feedback dos testers)
                      |
        Early access pago  ->  assinantes no lançamento
```

O que já está no site (RED-56):

- **Origem do cadastro**: o `?ref=` do parceiro ou o UTM de cada link fica gravado com o cadastro,
  mesmo se a pessoa navegar pelo site antes.
- **Página do programa**: `/partners`, com a proposta, o kit de mídia e o formulário de
  candidatura.
- **Apoiadores**: a página `/supporters`.
- **Privacidade**: a política `/privacy`, linkada nos dois formulários e no rodapé.
- **Comunidade**: os links do Canal do WhatsApp e do Discord aparecem sozinhos quando
  `NEXT_PUBLIC_WHATSAPP_CHANNEL_URL` e `NEXT_PUBLIC_DISCORD_URL` forem configuradas na Vercel.

## Checklist do dono (antes da semana 1)

- [ ] **X**: conta do jogo e/ou pessoal, bio com o link de bio (`X_POSTS.md`), foto, post fixado com o
      melhor clipe. Assinar o Premium (não o Basic) durante as 6 semanas.
- [ ] **Clipes**: gravar 8 a 10 clipes de 15 a 40 s com a liga de demonstração (`docs/DEMO_LEAGUE.md`):
      4ª descida, virada no fim, decisão de contrato, depth chart, classificação. Hoje só a Central
      está pronta para a demo; outras telas precisam ser preparadas antes de aparecer em clipe.
- [ ] **Email**: escolher o serviço de envio (Kit grátis até 10 mil inscritos ou Brevo) e importar a
      tabela `newsletter_signups`. Todo email com link para sair.
- [ ] **WhatsApp**: número dedicado (chip ou eSIM) no WhatsApp Business, criar o Canal e colocar o link
      em `NEXT_PUBLIC_WHATSAPP_CHANNEL_URL`.
- [ ] **Discord**: servidor com #bugs, #ideias, #resultados e #parceiros; link em
      `NEXT_PUBLIC_DISCORD_URL` quando abrir para os testers.
- [ ] **Parceiros**: lista de 20 a 30 perfis possíveis (`PARTNER_OUTREACH.md`, "Quem procurar").

O agente não posta, não cria contas e não manda mensagens: tudo acima é do dono.

## Calendário

Horários de Brasília. O horário de verão americano acaba em 1º/nov: a partir daí os jogos de
domingo começam às 15h (antes, 14h) e os da noite às 22h20 (antes, 21h20).

| Semana | Datas           | O que fazer                                                                                                                                                                                 |
| ------ | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0      | 12 a 18/out     | Checklist acima; gravar os clipes.                                                                                                                                                          |
| 1      | 19 a 25/out     | Posts 1, 2, 5 e 6; fio de apresentação. Domingo: post 7 antes do primeiro jogo e 30 min respondendo perfis de futebol americano. Montar a lista de parceiros.                               |
| 2      | 26/out a 1º/nov | Enquete (post 3) e diário de dev (post 4). DMs para os 15 primeiros parceiros; meta de 5 aceites.                                                                                           |
| 3      | 2 a 8/nov       | Post 8: convites para os primeiros 50 a 100 da lista; Discord aberto para eles. Primeiros parceiros publicam (post 9 e a versão do parceiro).                                               |
| 4      | 9 a 15/nov      | Diário de dev com o que os testers acharam. Enquete de formato (post 10). Segunda onda de convites e de DMs.                                                                                |
| 5      | 16 a 22/nov     | Anunciar o early access (data, o que inclui e quantas vagas) por email, depois Canal e X. Parceiros recebem os links finais.                                                                |
| 6      | 23 a 29/nov     | Abrir o early access para a lista 24 h antes do público. Feriado de Ação de Graças (26/nov) rende conversa; a Black Friday (27/nov) dá urgência sem desconto. Fechar os números por origem. |

Se o early access não estiver pronto até 29/nov, mantenha as semanas 0 a 4 e mova as semanas 5 e 6
para a data real.

Cadência nos dias úteis: 1 post por dia (rodízio de clipe, diário de dev, recurso, enquete,
pergunta), 1 fio e 1 enquete por semana. Diário de dev e recurso às 12h ou entre 16h e 17h.

## Medição

| Etapa     | Métrica                                                                          | Onde ver                                     |
| --------- | -------------------------------------------------------------------------------- | -------------------------------------------- |
| Alcance   | impressões, visitas ao perfil, cliques por post                                  | X Analytics                                  |
| Lista     | cadastros por origem e campanha, por semana                                      | `newsletter_signups`                         |
| Parceiros | candidaturas e cadastros por parceiro                                            | `partner_applications`, `newsletter_signups` |
| Canal     | seguidores do Canal                                                              | app do WhatsApp                              |
| Teste     | convidados que entraram, criaram franquia, jogaram o jogo 1, chegaram à semana 6 | banco do jogo                                |

Consultas no SQL Editor do Supabase:

```sql
-- Cadastros por origem (parceiro, x, website) e campanha, por semana
select date_trunc('week', created_at) as semana, source, utm_medium, utm_campaign, count(*)
from newsletter_signups
group by 1, 2, 3, 4
order by 1 desc, 5 desc;

-- Cadastros por parceiro nos últimos 14 dias
select source as parceiro, count(*)
from newsletter_signups
where created_at > now() - interval '14 days' and source not in ('website', 'x')
group by 1
order by 2 desc;

-- Candidaturas de parceiros
select created_at, name, email, platform, audience, profile_url, source
from partner_applications
order by created_at desc;
```

Regra de decisão: a semana 1 dá a linha de base; parceiro com menos de 10 cadastros em 2 semanas não
renova o nível; formato que dobrar a média vira série.

## Decisões de preço e de canal

**Recomendação do research (opção B)**, ainda não decidida (perguntas abaixo):

- teste fechado grátis agora, por convite da lista, em ondas de 50 a 100 pessoas;
- Pacote Fundador de R$ 49,90, pagamento único, limitado (ex.: 500), com o early access e 12 meses
  de acesso depois do lançamento;
- no lançamento, grátis até a semana 6 da primeira temporada; depois R$ 9,90/mês (cartão) ou
  R$ 69,90/ano (Pix ou cartão);
- Pix via Mercado Pago ou Pagar.me para o pagamento único; evitar provedores com tarifa fixa alta.

Nenhum preço aparece no site nem nos posts até a decisão.

**Canais**: email como lista oficial; Canal do WhatsApp para avisos curtos (1 a 3 por semana);
Discord para os testers; grupo do WhatsApp só se for um "conselho" pequeno, avisando que os números
ficam visíveis.

## Perguntas para o dono

As mesmas da seção "Perguntas para o dono" do spec (`specs/056-launch-marketing/spec.md`):

1. Preço: segue a opção B?
2. Data do early access: abertura na semana de 23 a 29/nov se mantém?
3. Paywall: semana 6, semana 4 ou a temporada 1 inteira grátis?
4. Fundador: quantas unidades, e 12 ou 24 meses?
5. Comissão dos parceiros: 30% sobre Fundador e anual, por 90 dias?
6. Formalização e pagamento: já existe CNPJ (ME)? Qual provedor?
7. WhatsApp: número dedicado para o projeto?
8. Discord: só para os testers?
9. Perfil no X: conta do jogo, pessoal ou as duas?
10. Orçamento: X Premium durante as 6 semanas?
11. Serviço de email: Kit ou Brevo?
12. Horas por semana para posts e respostas?
