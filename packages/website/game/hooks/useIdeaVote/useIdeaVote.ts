'use client';

import { useRef, useState } from 'react';

import { setIdeaVote } from '@game/server/actions/ideas/setIdeaVote';

import { ideaMessages } from '@/lib/ideas/ideaMessages';

interface VoteState {
  voted: boolean;
  votes: number;
}

export function useIdeaVote({ ideaId, voted, votes }: VoteState & { ideaId: string }) {
  const [state, setState] = useState<VoteState>({ voted, votes });
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const busy = useRef(false);

  const toggle = async () => {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setMessage(null);
    const previous = state;
    const wanted = !previous.voted;
    setState({ voted: wanted, votes: previous.votes + (wanted ? 1 : -1) });
    try {
      const result = await setIdeaVote({ ideaId, voted: wanted });
      if (result.ok) {
        setState({ voted: result.data.voted, votes: result.data.votes });
      } else {
        setState(previous);
        setMessage(result.message ?? ideaMessages.voteFailed);
      }
    } catch {
      setState(previous);
      setMessage(ideaMessages.voteFailed);
    } finally {
      busy.current = false;
      setPending(false);
    }
  };

  return { ...state, pending, message, toggle };
}
