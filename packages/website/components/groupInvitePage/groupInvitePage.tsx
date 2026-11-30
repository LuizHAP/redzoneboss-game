import { InviteNotice } from './components/inviteNotice/inviteNotice';
import { InviteOpenedEvent } from './components/inviteOpenedEvent/inviteOpenedEvent';
import { MemberInvite } from './components/memberInvite/memberInvite';
import { VisitorInvite } from './components/visitorInvite/visitorInvite';
import type { GroupInvitePageProps } from './types';

import { GROUP_TEXTS, groupRefusalMessage } from '@/lib/groups/groupMessages';

function Body({ view }: Pick<GroupInvitePageProps, 'view'>) {
  switch (view.kind) {
    case 'visitor':
      return <VisitorInvite returnUrl={view.joinPath} />;
    case 'ready':
      return <MemberInvite code={view.code} preview={view.preview} username={view.username} />;
    case 'already_member':
      return (
        <InviteNotice
          code="already_member"
          message={GROUP_TEXTS.alreadyMember}
          groupId={view.groupId}
        />
      );
    case 'username_not_chosen':
      return (
        <InviteNotice
          code="username_not_chosen"
          message={groupRefusalMessage('username_not_chosen')}
          returnUrl={view.joinPath}
        />
      );
    case 'locked':
      return <InviteNotice code="locked" message={groupRefusalMessage('locked', view.minutes)} />;
    case 'wrong_code':
      return <InviteNotice code="wrong_code" message={groupRefusalMessage('wrong_code')} />;
  }
}

export function GroupInvitePage({ view }: GroupInvitePageProps) {
  return (
    <main className="mx-auto w-full max-w-[560px] px-4 py-8" data-testid="group-invite-page">
      <section className="rounded-lg border bg-card p-4 text-card-foreground sm:p-5">
        <Body view={view} />
      </section>
      <InviteOpenedEvent signedIn={view.kind !== 'visitor'} />
    </main>
  );
}
