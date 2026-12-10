import { MVD_SCRIPT_SRC } from './mvdConfig';
import type { MvdScriptOptions } from './types';

// A plain element, not next/script: Next dedupes by src per page session and would skip the
// conversion tag after the plain one ran.
export function loadMvdScript({ key, event, onLoad }: MvdScriptOptions): void {
  const already = Array.from(document.scripts).some(
    (script) =>
      script.getAttribute('src') === MVD_SCRIPT_SRC &&
      script.hasAttribute('data-evento') === (event !== undefined)
  );
  if (already) return;
  const script = document.createElement('script');
  script.src = MVD_SCRIPT_SRC;
  script.async = true;
  script.setAttribute('data-k', key);
  if (event !== undefined) script.setAttribute('data-evento', event);
  if (onLoad !== undefined) script.addEventListener('load', onLoad, { once: true });
  document.head.appendChild(script);
}
