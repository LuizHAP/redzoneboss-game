export interface Campaign {
  ref?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
}

export interface SignupOrigin {
  source: string;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
}
