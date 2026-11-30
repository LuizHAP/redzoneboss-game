const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// A uuid column throws on any other text, which would tell a probe apart from an unknown group.
export function isGroupId(value: string): boolean {
  return UUID.test(value);
}
