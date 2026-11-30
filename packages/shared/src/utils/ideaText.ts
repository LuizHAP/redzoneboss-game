// C0 controls except the newline (0x0A); Postgres refuses NUL in text.
const CONTROL_CHARACTERS = /[\u0000-\u0009\u000B-\u001F]/g;

export function cleanIdeaText(text: string): string {
  return text.replace(/\r\n/g, '\n').replace(CONTROL_CHARACTERS, '').trim();
}

export function ideaTextLength(text: string): number {
  return [...text].length;
}
