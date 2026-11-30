export interface ConfirmPanelProps {
  title: string;
  body: string;
  confirmLabel: string;
  tone: 'danger' | 'primary';
  pending: boolean;
  onConfirm(): void;
  onCancel(): void;
}
