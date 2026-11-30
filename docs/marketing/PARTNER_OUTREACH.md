# Parceiros: abordagem e proposta

Para fan pages, podcasts independentes, criadores de fantasy e canais de futebol americano. A
página pública do programa é `https://redzoneboss.com/partners`; este arquivo traz as mensagens e o
passo a passo do dono.

## Quem procurar

- Fan pages e perfis por time e perfis gerais de futebol americano, de preferência com até 50 mil
  seguidores (o research lista exemplos).
- Podcasts independentes, por time ou gerais, com episódio semanal.
- Criadores e ligas de fantasy: o público já gosta de gerir elenco e números.
- Canais de vídeo e streams que façam conteúdo de jogos.

Fica de fora: perfis oficiais da liga, das franquias e das emissoras (o caminho com eles seria
licença), e fã-clubes oficiais de franquias, que podem recusar para não misturar marcas.

## Primeira mensagem (DM)

> Oi, [nome]! Acompanho o [perfil] faz um tempo, curti muito [episódio ou post específico].
>
> Sou o Luiz, dev brasileiro, e estou fazendo sozinho o Redzone Boss: um manager de futebol americano no navegador, estilo Brasfoot. Você é GM e head coach, monta o elenco dentro do teto salarial e chama as jogadas ao vivo.
>
> Queria te dar acesso pra jogar antes de todo mundo. Se você curtir, a ideia é uma parceria: vagas no teste fechado pra sua audiência, um link seu que conta quem entrou por você, e o seu nome na página de apoiadores do site. Se não curtir, sem problema nenhum, não precisa postar nada.
>
> Te mando um vídeo de 1 minuto ou já o acesso?

## Segunda mensagem (uma semana sem resposta)

> Oi, [nome]! Só retomando a mensagem sobre o Redzone Boss, o manager de futebol americano no navegador. Se fizer sentido, os detalhes do programa estão em redzoneboss.com/partners. Se não for o momento, tudo bem, obrigado!

Depois disso, não insista.

## A proposta (um parágrafo)

> **Programa de parceiros do Redzone Boss:** enquanto a parceria durar, você tem acesso antecipado ao jogo, vagas garantidas no teste fechado para a sua audiência (sem sorteio: vão para quem usar o seu link primeiro), um link próprio que mostra quantas pessoas entraram por você, o seu nome e perfil na página de apoiadores e um kit de mídia pronto. Comissão sobre vendas será definida junto com o preço do jogo. Em troca, pedimos um post ou vídeo com o jogo quando o teste fechado abrir, o link na bio ou na descrição por 30 dias e uma menção quando as vendas abrirem, sempre com o rótulo de parceria paga da plataforma ou #publi, e sem marcas, nomes ou logos de times, jogadores ou estádios da liga profissional. Qualquer lado pode encerrar com aviso de 7 dias.

## Do aceite ao link

1. O parceiro se candidata em `redzoneboss.com/partners` (ou você manda o link do formulário).
2. A candidatura aparece na tabela `partner_applications` do Supabase (Table Editor).
3. Escolha o nome do link: só letras minúsculas, números e hífen, de 2 a 40 caracteres, por exemplo
   `quarta-pra-uma`.
4. Mande o link: `https://redzoneboss.com/?ref=quarta-pra-uma`. Para o parceiro levar a uma página
   específica, o `ref` funciona em qualquer endereço do site (`/partners?ref=quarta-pra-uma`).
5. Para um prospecto de fora do X, a fila (`/admin/partners/queue`) faz o link: depois de "Aprovar",
   use "Gerar link" e "Copiar link", e cole o link na mensagem que você manda. O `?ref=` feito à mão
   acima fica para o parceiro que se candidata em `/partners`. Como a origem aparece no PostHog e no
   painel está em [SIGNUP_ATTRIBUTION.md](SIGNUP_ATTRIBUTION.md).
6. Combine a data do post e lembre do rótulo de parceria paga ou #publi.
7. Quando o parceiro trouxer gente, acrescente o nome dele em
   `packages/website/lib/supporters/supporters.ts` para aparecer em `/supporters`.

## Regras que valem para todo parceiro

- **Rótulo**: "Parceria paga" da plataforma (X, Instagram) e #publi visível, como pede o guia do
  CONAR de maio de 2026. A marca precisa acompanhar e corrigir o que os parceiros publicam.
- **Sem sorteio**: sorteio promocional depende de autorização da SPA/MF (Lei 5.768/71). Use vagas
  por ordem de chegada pelo link.
- **Sem marcas da liga**: nada de nomes, logos ou cores de times, nomes de jogadores ou de estádios,
  nem sugestão de ligação com a liga ou com emissoras.
- **Nunca importe** listas ou seguidores do parceiro: cada pessoa se cadastra pelo link.

## Quando renovar

Na semana 1 registre a linha de base. Parceiro que trouxer menos de 10 cadastros em 2 semanas não
renova o nível; formato de post que dobrar a média vira série. As contas estão em `LAUNCH_PLAN.md`,
em "Medição".
