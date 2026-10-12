import { ContentBlock } from '@/components/contentBlock/contentBlock';
import { SITE_CONFIG } from '@/lib/constants';

const FILES = [
  { href: '/brand/wordmark-dark.svg', label: 'Logo para fundo escuro (SVG)' },
  { href: '/brand/wordmark-light.svg', label: 'Logo para fundo claro (SVG)' },
  { href: '/brand/icon.svg', label: 'Ícone (SVG)' },
  { href: '/brand/share-pt.png', label: 'Imagem de compartilhamento (1200×630)' },
  { href: '/hqPreview.webp', label: 'Tela da Central (1440×1180)' },
];

const ONE_LINE =
  'Redzone Boss: manager de futebol americano no navegador, em que você monta o elenco e chama as jogadas.';

const PARAGRAPH =
  'O Redzone Boss é um simulador de gestão de futebol americano feito por um dev brasileiro. Você é GM e head coach: monta o elenco, administra o teto salarial e, no dia do jogo, chama cada jogada da beira do campo. Roda no navegador, no computador e no celular, sem instalar nada.';

const FACTS = [
  'Gênero: manager de futebol americano.',
  'Onde joga: no navegador, no computador e no celular.',
  'Liga: 32 franquias, temporadas de 18 semanas e playoffs.',
  'Destaques: play calling ao vivo, elenco, contratos, teto salarial e depth chart.',
  'Fase: em desenvolvimento, com teste fechado em breve.',
  `Site e contato: redzoneboss.com e ${SITE_CONFIG.email}.`,
];

export function MediaKit() {
  return (
    <div className="flex flex-col gap-10">
      <ContentBlock
        title="Kit de mídia"
        items={FILES.map((file) => (
          <a
            key={file.href}
            href={file.href}
            download
            className="text-site-amber underline underline-offset-2"
          >
            {file.label}
          </a>
        ))}
      />
      <ContentBlock title="Textos prontos">
        <p className="m-0 text-[17px] leading-relaxed text-site-body">{ONE_LINE}</p>
        <p className="m-0 text-[17px] leading-relaxed text-site-body">{PARAGRAPH}</p>
        <ul className="m-0 flex list-disc flex-col gap-2 pl-5 text-[17px] leading-relaxed text-site-body">
          {FACTS.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      </ContentBlock>
    </div>
  );
}
