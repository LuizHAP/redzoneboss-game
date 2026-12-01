import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components';

import type { AuthEmailProps } from './types';

// Email clients drop SVG and web fonts, so the wordmark is a PNG the site serves
const WORDMARK_URL = 'https://redzoneboss.com/brand/wordmark-email.png';
const FONT = 'Arial, Helvetica, sans-serif';
const COLORS = {
  page: '#0f0505',
  card: '#1a0a0a',
  line: '#3a1414',
  red: '#dc2626',
  amber: '#fbbf24',
  ink: '#e8e2e2',
  muted: '#a39a9a',
  faint: '#7a7070',
};

const text = { fontFamily: FONT, fontSize: '16px', lineHeight: '24px', color: COLORS.ink };
const small = { fontFamily: FONT, fontSize: '12px', lineHeight: '18px', color: COLORS.faint };

/** A Redzone Boss account email: the wordmark over a dark card, one red button, the link spelled out. */
export function AuthEmail({
  preview,
  heading,
  paragraphs,
  buttonLabel,
  url,
  note,
  lang = 'pt-BR',
  fallbackText = 'O botão não funcionou? Copie este link no navegador:',
  footer = 'Você recebeu este e-mail por causa de uma conta no Redzone Boss.',
}: AuthEmailProps) {
  return (
    <Html lang={lang}>
      <Head>
        <meta name="color-scheme" content="dark" />
        <meta name="supported-color-schemes" content="dark" />
      </Head>
      <Preview>{preview}</Preview>
      <Body style={{ margin: 0, padding: '32px 16px', backgroundColor: COLORS.page }}>
        <Container style={{ maxWidth: '560px' }}>
          <Section style={{ paddingBottom: '24px' }}>
            <Link href="https://redzoneboss.com">
              <Img src={WORDMARK_URL} width="220" height="43" alt="Redzone Boss" />
            </Link>
          </Section>
          <Section
            style={{
              backgroundColor: COLORS.card,
              border: `1px solid ${COLORS.line}`,
              borderTop: `4px solid ${COLORS.red}`,
              borderRadius: '12px',
              padding: '36px 32px',
            }}
          >
            <Heading
              as="h1"
              style={{
                margin: '0 0 16px',
                fontFamily: FONT,
                fontSize: '26px',
                lineHeight: '32px',
                fontWeight: 800,
                letterSpacing: '0.5px',
                textTransform: 'uppercase',
                color: '#ffffff',
              }}
            >
              {heading}
            </Heading>
            {paragraphs.map((paragraph, i) => (
              <Text key={i} style={{ ...text, margin: '0 0 14px' }}>
                {paragraph}
              </Text>
            ))}
            <Section style={{ margin: '28px 0' }}>
              <Button
                href={url}
                style={{
                  backgroundColor: COLORS.red,
                  borderRadius: '8px',
                  borderBottom: `4px solid ${COLORS.amber}`,
                  padding: '14px 28px',
                  fontFamily: FONT,
                  fontSize: '15px',
                  lineHeight: '20px',
                  fontWeight: 800,
                  letterSpacing: '1px',
                  textTransform: 'uppercase',
                  color: '#ffffff',
                }}
              >
                {buttonLabel}
              </Button>
            </Section>
            <Text style={{ ...small, fontSize: '13px', lineHeight: '20px', color: COLORS.muted }}>
              {note}
            </Text>
            <Text style={{ ...small, margin: '16px 0 0' }}>
              {fallbackText}
              <br />
              <Link href={url} style={{ color: COLORS.amber, wordBreak: 'break-all' }}>
                {url}
              </Link>
            </Text>
          </Section>
          <Text style={{ ...small, padding: '24px 8px 0' }}>
            {footer}
            <br />
            <Link href="https://redzoneboss.com" style={{ color: COLORS.muted }}>
              redzoneboss.com
            </Link>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
