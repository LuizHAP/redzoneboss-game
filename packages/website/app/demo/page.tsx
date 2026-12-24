import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';

import { DemoScreen } from '@game/screens/demoScreen/demoScreen';
import { demoGate } from '@game/server/demo/demoGate';
import { readDemoTeams } from '@game/server/demo/demoTeamsData';

const TITLE = 'Demo · Redzone Boss';
const DESCRIPTION =
  'Jogue um quarto de futebol americano contra a IA, direto no navegador, sem criar conta.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/demo' },
  openGraph: {
    title: 'Jogue a demo do Redzone Boss',
    description: 'Um quarto, poucos minutos, sem cadastro. Você chama as quartas descidas.',
  },
};

export default async function DemoPage() {
  // The flag's cache reads the clock, which a prerender may not do.
  await connection();
  if (!(await demoGate())) notFound();
  return <DemoScreen teams={await readDemoTeams()} />;
}
