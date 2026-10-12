import type { PolicySection } from './types';

import { SITE_CONFIG } from '@/lib/constants';

export const PRIVACY_UPDATED_AT = '12 de outubro de 2026';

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
      'Contas do jogo: o jogo ainda não está aberto ao público. Quando abrir, esta política passa a cobrir as contas.',
    ],
  },
  {
    title: 'Ferramentas de análise',
    paragraphs: [
      'O site usa o PostHog para contar visitas e o cadastro na lista, o que inclui o email informado no cadastro. Em produção, o site também pode carregar o Google Analytics e o Google Tag Manager. Essas ferramentas usam identificadores no seu navegador para contar visitas.',
    ],
  },
  {
    title: 'Para que usamos',
    items: [
      'Enviar novidades do projeto e convites para testes, a quem está na lista.',
      'Avaliar e responder candidaturas ao programa de parceiros.',
      'Saber de onde vêm os cadastros, para medir parceiros e campanhas.',
      'Proteger os formulários contra abuso, com o endereço IP.',
      'Entender como o site é usado, com as ferramentas de análise.',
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
      'Só com os serviços que fazem o site funcionar: Vercel (hospedagem), Supabase (banco de dados), PostHog e Google (análise). Esses serviços podem guardar os dados fora do Brasil. Não vendemos nem cedemos dados a ninguém.',
    ],
  },
  {
    title: 'Por quanto tempo',
    items: [
      'Lista de novidades: até você pedir para sair ou até a lista acabar.',
      'Candidaturas de parceiros: até 12 meses depois do último contato.',
      'Dados das ferramentas de análise: pelos prazos de cada ferramenta.',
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
