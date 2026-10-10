'use client';

import { useEffect } from 'react';

const SIGNUP_HASH = '#signup';

export function FocusOnSignupHash({ fieldId }: { fieldId: string }) {
  useEffect(() => {
    const focusField = () => {
      document.getElementById(fieldId)?.focus({ preventScroll: true });
    };
    const focusIfAtSignup = () => {
      if (window.location.hash === SIGNUP_HASH) {
        focusField();
      }
    };
    // A second click on a #signup link leaves the hash unchanged, so no hashchange fires.
    const focusAfterSignupLink = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest(`a[href="${SIGNUP_HASH}"]`)) {
        window.setTimeout(focusField, 0);
      }
    };

    focusIfAtSignup();
    window.addEventListener('hashchange', focusIfAtSignup);
    document.addEventListener('click', focusAfterSignupLink);
    return () => {
      window.removeEventListener('hashchange', focusIfAtSignup);
      document.removeEventListener('click', focusAfterSignupLink);
    };
  }, [fieldId]);

  return null;
}
