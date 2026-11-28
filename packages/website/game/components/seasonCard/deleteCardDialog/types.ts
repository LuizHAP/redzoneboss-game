export interface DeleteCardLabels {
  title: string;
  body: string;
  cancel: string;
  confirm: string;
}

export interface DeleteCardDialogClassNames {
  content?: string;
  title?: string;
  body?: string;
  cancel?: string;
  confirm?: string;
}

export interface DeleteCardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isDeleting: boolean;
  failure: string | null;
  labels: DeleteCardLabels;
  /** The dialog's look, from the screen that opens it (the game or the site). */
  classNames?: DeleteCardDialogClassNames;
}
