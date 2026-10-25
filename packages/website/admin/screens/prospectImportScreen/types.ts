export interface ProspectImportScreenProps {
  /** The stored handles and their links, to review the paste before it is sent */
  known: { handles: string[]; refs: [string, string][] };
}
