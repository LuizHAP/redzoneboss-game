export interface SignedRequest {
  id: string | null;
  timestamp: string | null;
  signature: string | null;
  body: string;
}

/** The part of a Resend webhook event the panel reads. */
export interface ResendEvent {
  type: string;
  created_at: string;
  data: {
    email_id?: string;
    tags?: Record<string, string> | { name: string; value: string }[];
  };
}
