import type { PolicySection } from './types';

import { SITE_CONFIG } from '@/lib/constants';

export const PRIVACY_UPDATED_AT = '8 de dezembro de 2026';

export const privacySections: PolicySection[] = [
  {
    title: 'Quem cuida dos seus dados',
    paragraphs: [
      `O controlador dos dados é o ${SITE_CONFIG.name}, um projeto independente de jogo de gestão de futebol americano. Para qualquer pedido sobre os seus dados, escreva para ${SITE_CONFIG.email}.`,
    ],
  },
  {
    title: 'O que guardamos',
    items: [
      'Lista de novidades: nome, email, idioma do navegador, endereço IP, descrição do navegador (user agent), a origem do cadastro (o parceiro ou a campanha do link pelo qual você chegou) e a data.',
      'Programa de parceiros: nome, email, link do perfil, plataforma, faixa de audiência, a mensagem que você escrever, a data do consentimento, a origem, o endereço IP, a descrição do navegador e a data.',
      'Contas do jogo: email, nome de usuário, a senha (guardada cifrada pela Supabase), a franquia, as carreiras e os jogos. Enquanto o jogo não abre ao público, guardamos também a lista de emails convidados para jogar.',
      'Grupos de amigos: o nome do grupo, o código do convite, quem criou o grupo, quem entrou e quando, e as tentativas de código errado (a sua conta e a hora, nunca o código digitado), que apagamos depois de 7 dias.',
      'Ligas com amigos: o clube que você assume, se marcou "pronto" na semana aberta, o horário-limite da liga e o fuso do dono, e como cada semana fechou (por todos prontos, pelo prazo ou pelo dono) e quais clubes a IA jogou. Os jogos da liga ficam no campeonato compartilhado da liga.',
      'Entrada com Google, Apple ou Discord: o serviço que você escolher nos passa o seu email, o seu nome e a foto do perfil, que a Supabase guarda junto da conta, além do identificador da sua conta nesse serviço. O jogo usa o email para conferir o convite e manter a conta; a senha desse serviço nunca chega até nós. A Apple pode passar um email de retransmissão no lugar do seu, se você escolher ocultá-lo.',
      'Mural de ideias: o título e a descrição que você escrever, se você escolheu mostrar o nome de usuário ou ser anônimo, a data, a sua conta, o motivo de uma recusa e os votos que você der. O seu email nunca aparece no mural.',
      'Quem chega pelo mamãe virei dev: o número do clique em "Visitar" na nossa ficha de lá, guardado no seu navegador por 30 dias. Esse número não vai para o nosso banco de dados.',
    ],
  },
  {
    title: 'Ferramentas de análise',
    paragraphs: [
      'O site usa o PostHog para contar visitas e o cadastro na lista, o que inclui o email informado no cadastro. No jogo, o PostHog conta as visitas às telas e registra a criação da conta e a forma de entrar (email, Google, Apple ou Discord), a escolha do nome de usuário e da franquia, os jogos iniciados e terminados com o placar, as semanas avançadas, as mudanças no elenco e nas configurações, as escolhas feitas durante a partida (velocidade, pausa, decisões de 4ª descida) e as partes do jogo usadas. Esses registros vão ligados ao identificador da conta e a se ela é convidada ou de administrador, nunca ao email. Em produção, o site também pode carregar o Google Analytics e o Google Tag Manager. Essas ferramentas usam identificadores no seu navegador para contar visitas.',
    ],
  },
  {
    title: 'Para que usamos',
    items: [
      'Enviar novidades do projeto e convites para testes, a quem está na lista.',
      'Manter a sua conta e o seu jogo, e enviar os emails da conta, como o link para trocar a senha.',
      'Avaliar e responder candidaturas ao programa de parceiros.',
      'Saber de onde vêm os cadastros, para medir parceiros e campanhas.',
      'Proteger os formulários contra abuso, com o endereço IP.',
      'Mostrar no mural de ideias, aos jogadores do jogo, o título e a descrição das ideias aprovadas, com o seu nome de usuário só se você escolher mostrá-lo, e o número de votos de cada ideia.',
      'Permitir que a administração do jogo veja o seu nome de usuário em toda ideia que você enviar, mesmo as anônimas, para moderar e conter abuso, e limitar o envio a 3 ideias a cada 7 dias.',
      'Entender como o site é usado, com as ferramentas de análise.',
      'Mostrar o seu nome de usuário, o seu time e os seus pontos aos membros dos grupos em que você entrar. O seu email nunca aparece.',
      'Mostrar o seu nome de usuário, o seu clube, se você está pronto e os resultados da liga aos membros das ligas em que você entrar. O seu email nunca aparece.',
      'Limitar as tentativas de código para entrar em grupos.',
      'Avisar o mamãe virei dev, só para quem chegou pela nossa ficha de lá, quando você termina de criar uma conta do jogo, para que ele conte o cadastro.',
    ],
  },
  {
    title: 'Base legal',
    paragraphs: [
      'A lista de novidades e o contato com parceiros dependem do seu consentimento (LGPD, art. 7º, I). A proteção contra abuso e as estatísticas de uso se apoiam no legítimo interesse (art. 7º, IX).',
    ],
  },
  {
    title: 'Com quem compartilhamos',
    paragraphs: [
      'Só com os serviços que fazem o site funcionar: Vercel (hospedagem), Supabase (banco de dados e contas), Google, Apple e Discord (entrada na conta, para quem escolher um deles), Resend (envio dos emails da conta), mamãe virei dev (aviso de cadastro), PostHog e Google (análise). Esses serviços podem guardar os dados fora do Brasil. Não vendemos nem cedemos dados a ninguém. Quem chega pelo mamãe virei dev tem o número do clique e o evento "cadastro" enviados a ele quando cria uma conta do jogo, e o site dele recebe o endereço IP e a descrição do navegador ao carregar o script; a quem não chegou por lá, nada é enviado. Se o seu navegador envia o sinal Global Privacy Control, não carregamos nada dele e apagamos o número guardado.',
    ],
  },
  {
    title: 'Por quanto tempo',
    items: [
      'Lista de novidades: até você pedir para sair ou até a lista acabar.',
      'Candidaturas de parceiros: até 12 meses depois do último contato.',
      'Contas do jogo: até você pedir a remoção da conta.',
      'Grupos de amigos: até você sair do grupo ou ser removido dele; o grupo acaba quando o último membro sai.',
      'Ligas com amigos: até você sair da liga ou ser removido dela; o campeonato da liga é apagado quando o último técnico sai.',
      'Dados das ferramentas de análise: pelos prazos de cada ferramenta.',
      'Número do clique do mamãe virei dev: 30 dias no seu navegador, ou até o aviso de cadastro ser enviado.',
      'Mural de ideias: as ideias e os votos ficam até você pedir a remoção da conta ou da ideia; uma ideia recusada fica guardada com o motivo, visível só para você e para a administração.',
    ],
  },
  {
    title: 'Seus direitos',
    paragraphs: [
      `Pela LGPD (art. 18), você pode pedir a confirmação de que tratamos seus dados, acesso, correção, anonimização ou eliminação, portabilidade e informação sobre com quem compartilhamos, e pode revogar o consentimento a qualquer momento. Basta escrever para ${SITE_CONFIG.email}; respondemos em até 15 dias.`,
    ],
  },
  {
    title: 'Como sair',
    paragraphs: [
      `Para sair da lista ou retirar uma candidatura, escreva para ${SITE_CONFIG.email}. Quando a lista começar a receber emails, cada um terá um link para sair.`,
    ],
  },
  {
    title: 'Mudanças nesta política',
    paragraphs: ['Quando esta política mudar, a data de atualização no topo da página muda junto.'],
  },
];
