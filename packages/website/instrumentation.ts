import type { Instrumentation } from 'next';

// posthog-node needs Node's APIs; the hook also loads in the edge runtime, where it stays silent.
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { captureServerException } = await import('@game/server/analytics/captureServerException');
  captureServerException(error, request, context);
};
