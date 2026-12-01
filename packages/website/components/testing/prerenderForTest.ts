import type { ReactElement } from 'react';
import { prerender } from 'react-dom/static';

// Renders a server component tree as the server would, then does what React's inline scripts do
// in the browser and jsdom does not: moves each streamed boundary into its slot over its fallback.
export async function prerenderForTest(element: ReactElement): Promise<HTMLElement> {
  const { prelude } = await prerender(element);
  document.body.innerHTML = await new Response(prelude).text();
  document.body.querySelectorAll<HTMLElement>('div[hidden][id^="S:"]').forEach((streamed) => {
    const slot = document.body.querySelector(`template#B\\:${streamed.id.slice(2)}`);
    while (slot?.nextSibling && !(slot.nextSibling instanceof Comment)) slot.nextSibling.remove();
    slot?.replaceWith(...streamed.childNodes);
    streamed.remove();
  });
  return document.body;
}
