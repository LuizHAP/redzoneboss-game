export interface IdeaFormProps {
  username: string;
  usernameChosen: boolean;
  limitReached: boolean;
}

export interface IdeaFormErrors {
  title: string | null;
  description: string | null;
}
