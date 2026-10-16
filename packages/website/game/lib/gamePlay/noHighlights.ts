import type { HighlightSequence } from './replayTypes';
import type { FieldHighlight } from './types';

// One empty list for every default: the field's highlight sequence starts over whenever its list
// changes, and a fresh [] on each render would start it over in a loop
export const NO_HIGHLIGHTS: FieldHighlight[] = [];

/** A field with nothing to replay */
export const NO_SEQUENCE: HighlightSequence = { highlight: null, replayKey: 'none', resting: true };
