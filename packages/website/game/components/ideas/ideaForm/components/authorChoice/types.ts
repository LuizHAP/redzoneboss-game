export interface AuthorChoiceProps {
  showUsername: boolean;
  onChange: (showUsername: boolean) => void;
  username: string;
  usernameChosen: boolean;
}
