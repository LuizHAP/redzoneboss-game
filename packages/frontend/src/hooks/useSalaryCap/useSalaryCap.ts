import { API_BASE_URL } from '@endzone/shared/constants/app';
import { useEffect, useState } from 'react';

interface SalaryCapResponse {
  success: boolean;
  data?: { salaryCap?: { teamCap?: number } };
}

/** The team's salary cap as the league rules set it, undefined until the server answers. */
export function useSalaryCap(teamId: string | undefined): number | undefined {
  const [teamCap, setTeamCap] = useState<number>();

  useEffect(() => {
    if (teamId === undefined) return;
    let cancelled = false;

    fetch(`${API_BASE_URL}/rosters/${teamId}/salary-cap`)
      .then((response) => (response.ok ? (response.json() as Promise<SalaryCapResponse>) : null))
      .then((body) => {
        const cap = body?.data?.salaryCap?.teamCap;
        if (!cancelled && cap !== undefined) setTeamCap(cap);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [teamId]);

  return teamCap;
}
