import {
  UnderlineTabsList,
  UnderlineTabsTrigger,
} from '@game/components/ui/underlineTabs/underlineTabs';

const TABS = [
  ['standings', 'Standings'],
  ['rankings', 'Rankings'],
  ['players', 'Players'],
  ['games', 'Games'],
  ['compare', 'Compare'],
] as const;

export function StandingsTabsList() {
  return (
    <UnderlineTabsList aria-label="Standings views">
      {TABS.map(([value, label]) => (
        <UnderlineTabsTrigger key={value} value={value}>
          {label}
        </UnderlineTabsTrigger>
      ))}
    </UnderlineTabsList>
  );
}
