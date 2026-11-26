export type AdminToolId = 'restart' | 'changeTeam' | 'resetSeason';

export interface AdminTool {
  id: AdminToolId;
  label: string;
  hint: string;
  variant: 'primary' | 'outline' | 'destructiveOutline';
  dialog: {
    title: string;
    description: string;
    confirmLabel: string;
    deleted: string[];
    kept: string[];
  };
}
