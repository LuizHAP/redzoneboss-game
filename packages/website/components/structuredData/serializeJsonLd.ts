// JSON.stringify leaves "<" as is, so a "</script>" inside the data would end the tag early.
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
