import type { BrowserEventProperties, ServerEventProperties } from './eventProperties';

export type BrowserEventName = keyof BrowserEventProperties;
export type ServerEventName = keyof ServerEventProperties;
export type EventName = BrowserEventName | ServerEventName;

export type EventSource = 'browser' | 'server';

export interface EventEntry<Source extends EventSource> {
  source: Source;
  /** What the event measures, in words the owner reads on a chart. */
  description: string;
  /** Why no dashboard chart reads this event; only for an event no chart uses. */
  offDashboard?: string;
}

export type EventCatalog = { [E in BrowserEventName]: EventEntry<'browser'> } & {
  [E in ServerEventName]: EventEntry<'server'>;
};

// An event without properties is sent without the argument.
export type PropertiesArgument<P> = keyof P extends never ? [] : [properties: P];

export interface TrackOptions {
  sendInstantly: true;
}

export type TrackArguments<P> = keyof P extends never
  ? [] | [properties: undefined, options: TrackOptions]
  : [properties: P, options?: TrackOptions];
