import Link from 'next/link';

import type { GroupRefusalNoticeProps } from './types';

import { buttonVariants } from '@game/components/ui/button/button';
import { cn } from '@game/lib/utils';
import { gamePaths, loginWithReturnUrl } from '@game/navigation/gamePaths';

const TONE = {
  bad: 'border-red-600 bg-red-600/10 dark:border-red-400 dark:bg-red-400/10',
  warn: 'border-amber-600 bg-amber-600/10 dark:border-amber-400 dark:bg-amber-400/10',
  quiet: 'border-border bg-muted',
} as const;

function toneOf(code: GroupRefusalNoticeProps['code']): keyof typeof TONE {
  if (code === 'wrong_code' || code === 'group_full') return 'bad';
  return code === 'already_member' || code === 'not_found' ? 'quiet' : 'warn';
}

function actionOf({ code, returnUrl, groupId }: GroupRefusalNoticeProps) {
  if (code === 'group_limit') return { label: 'Ver meus grupos', href: gamePaths.groups };
  if (code === 'not_found') return { label: 'Voltar para Grupos', href: gamePaths.groups };
  if (code === 'already_member' && groupId !== undefined) {
    return { label: 'Abrir o grupo', href: gamePaths.group(groupId) };
  }
  if (code === 'username_not_chosen') {
    return {
      label: 'Escolher nome de usuário',
      href:
        returnUrl === undefined
          ? gamePaths.username
          : loginWithReturnUrl(returnUrl, gamePaths.username),
      primary: true,
    };
  }
  return null;
}

export function GroupRefusalNotice(props: GroupRefusalNoticeProps) {
  const action = actionOf(props);
  return (
    <div>
      <div
        role="alert"
        className={cn(
          'mt-2 rounded-lg border border-l-4 px-3 py-2.5 text-sm leading-snug',
          TONE[toneOf(props.code)]
        )}
      >
        {props.message}
      </div>
      {action !== null && (
        <Link
          href={action.href}
          className={cn(
            buttonVariants({
              variant: action.primary === true ? 'default' : 'outline',
              size: 'lg',
            }),
            'mt-3 px-4 font-bold'
          )}
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
