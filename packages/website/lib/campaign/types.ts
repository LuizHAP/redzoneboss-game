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

export interface AccountOrigin {
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  referrerDomain: string | null;
}
