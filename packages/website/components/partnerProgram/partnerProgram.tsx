import { ContentBlock } from '@/components/contentBlock/contentBlock';

const FOR_WHO = [
  'Fan pages e perfis de futebol americano.',
  'Podcasts independentes, de times ou da liga como um todo.',
  'Criadores e ligas de fantasy.',
  'Canais de vídeo e streams.',
];

const YOU_GET = [
  'Acesso antecipado ao jogo enquanto a parceria durar.',
  'Vagas garantidas no teste fechado para a sua audiência, pelo seu link.',
  'Seu nome e o seu perfil na página de apoiadores.',
  'Um kit de mídia pronto, logo abaixo.',
  'Comissão sobre vendas: a definir junto com o preço do jogo.',
];

const WE_ASK = [
  'Um post ou vídeo com o jogo quando o teste fechado abrir.',
  'O seu link na bio ou na descrição por 30 dias.',
  'Uma menção quando as vendas abrirem.',
];

const RULES = [
  'Use o rótulo de parceria paga da plataforma ou #publi, como pede o guia do CONAR.',
  'Vagas por link, sem sorteio: sorteio promocional exige autorização do Ministério da Fazenda. As vagas vão para quem usar o seu link primeiro.',
  'Nas peças, nada de marcas da liga profissional, nomes ou logos de times, nomes de jogadores ou de estádios.',
  'Qualquer lado pode encerrar a parceria com aviso de 7 dias.',
];

export function PartnerProgram() {
  return (
    <div className="flex flex-col gap-10">
      <ContentBlock title="Para quem é" items={FOR_WHO} />
      <ContentBlock title="O que você ganha" items={YOU_GET} />
      <ContentBlock title="O que pedimos" items={WE_ASK} />
      <ContentBlock title="As regras" items={RULES} />
      <ContentBlock title="Como funciona o seu link">
        <p className="m-0 text-[17px] leading-relaxed text-site-body">
          Com a candidatura aprovada, você recebe um link como{' '}
          <code className="text-site-amber">redzoneboss.com/?ref=seu-perfil</code>. Quem entra na
          lista por ele conta para você, mesmo navegando pelo site antes de se cadastrar.
        </p>
      </ContentBlock>
    </div>
  );
}
