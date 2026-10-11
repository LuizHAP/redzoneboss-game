export interface GameButtonState {
  hasSession: boolean;
}

export interface GameButtonProps extends GameButtonState {
  placement: 'header' | 'top';
}
