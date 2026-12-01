'use client';

import { Turnstile } from '@marsidev/react-turnstile';

import type { CaptchaCheckProps } from './types';

export function CaptchaCheck({ captcha }: CaptchaCheckProps) {
  if (captcha.siteKey === null) return null;
  return (
    <div className="flex justify-center">
      <Turnstile
        key={captcha.generation}
        siteKey={captcha.siteKey}
        options={{ language: 'pt-br', size: 'normal', theme: 'auto' }}
        onSuccess={captcha.onToken}
        onExpire={captcha.onExpire}
        onError={captcha.onExpire}
      />
    </div>
  );
}
