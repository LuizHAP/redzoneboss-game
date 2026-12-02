'use client';

import { cleanGroupName } from '@endzone/shared/utils/groupName';
import { useState, type FormEvent } from 'react';

import type { CreateLeagueFormProps } from './types';

import { Button } from '@game/components/ui/button/button';
import { Input } from '@game/components/ui/input/input';
import { createLeague } from '@game/server/actions/leagues/createLeague';

import { LEAGUE_TEXTS, leagueRefusalMessage } from '@/lib/leagues/leagueMessages';

export function CreateLeagueForm({
  clubs,
  defaultTime,
  username,
  onCreated,
  done,
}: CreateLeagueFormProps) {
  const [name, setName] = useState('');
  const [time, setTime] = useState(defaultTime);
  const [teamId, setTeamId] = useState('');
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (cleanGroupName(name) === null) return setProblem(leagueRefusalMessage('invalid_name'));
    if (time === '') return setProblem(leagueRefusalMessage('invalid_time'));
    if (teamId === '') return setProblem(LEAGUE_TEXTS.clubLabel);
    setProblem(null);
    setPending(true);
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const result = await createLeague({ name, deadlineTime: time, timeZone, teamId });
    setPending(false);
    if (result.ok) return onCreated(result.data);
    setProblem(result.message ?? LEAGUE_TEXTS.failed);
  };

  return (
    <section className="min-w-0 rounded-lg border bg-card p-4 text-card-foreground sm:p-5">
      <form
        onSubmit={(event) => {
          void submit(event);
        }}
        noValidate
      >
        <label htmlFor="league-name" className="mb-1.5 block text-[13px] font-semibold">
          {LEAGUE_TEXTS.nameLabel}
        </label>
        <Input
          id="league-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={pending || done}
          autoComplete="off"
          className="h-11 text-[15px]"
        />
        <p className="mb-3.5 mt-1.5 text-xs text-muted-foreground">
          De 3 a 30 caracteres. Os membros veem o nome da liga.
        </p>
        <label htmlFor="league-time" className="mb-1.5 block text-[13px] font-semibold">
          {LEAGUE_TEXTS.deadlineLabel}
        </label>
        <Input
          id="league-time"
          type="time"
          value={time}
          onChange={(event) => setTime(event.target.value)}
          disabled={pending || done}
          className="h-11 w-40 text-[15px]"
        />
        <p className="mb-3.5 mt-1.5 text-xs text-muted-foreground">{LEAGUE_TEXTS.deadlineHelp}</p>
        <label htmlFor="league-club" className="mb-1.5 block text-[13px] font-semibold">
          {LEAGUE_TEXTS.clubLabel}
        </label>
        <select
          id="league-club"
          value={teamId}
          onChange={(event) => setTeamId(event.target.value)}
          disabled={pending || done}
          className="mb-3.5 h-11 w-full rounded-md border bg-background px-3 text-[15px]"
        >
          <option value="" />
          {clubs.map((club) => (
            <option key={club.teamId} value={club.teamId}>
              {club.name}
            </option>
          ))}
        </select>
        <p className="mb-3.5 text-[13px] text-muted-foreground">
          Seu nome de usuário <strong className="text-foreground">{username}</strong> aparece para
          os membros. Seu e-mail nunca aparece.
        </p>
        {problem !== null && (
          <p role="alert" className="mb-3 text-sm text-red-700 dark:text-red-400">
            {problem}
          </p>
        )}
        <Button type="submit" size="lg" className="px-4 font-bold" disabled={pending || done}>
          {LEAGUE_TEXTS.submit}
        </Button>
      </form>
    </section>
  );
}
