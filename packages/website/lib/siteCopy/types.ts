export interface SiteFeature {
  title: string;
  body: string;
}

export interface SiteQuestion {
  question: string;
  answer: string;
  email?: string;
}

export interface SiteCopy {
  navPreview: string;
  navFeatures: string;
  navNews: string;
  navCta: string;
  playGame: string;
  continueGame: string;
  eyebrow: string;
  h1a: string;
  h1b: string;
  lede: string;
  ctaJoin: string;
  ctaSee: string;
  suTitle: string;
  suSub: string;
  suName: string;
  suEmail: string;
  suErr: string;
  suBtn: string;
  suSending: string;
  suLegal: string;
  suPrivacy: string;
  okEyebrow: string;
  okTitle: string;
  okBody: string;
  pvEyebrow: string;
  pvTitle: string;
  pvBody: string;
  pvAlt: string;
  pvNote: string;
  viEyebrow: string;
  viTitle: string;
  vi1: string;
  vi2: string;
  ftEyebrow: string;
  ftTitle: string;
  features: readonly SiteFeature[];
  newsEyebrow: string;
  newsTitle: string;
  faqTitle: string;
  faq: readonly SiteQuestion[];
  joEyebrow: string;
  joTitle: string;
  joBody: string;
  joInstagram: string;
  joWhatsapp: string;
  foot: string;
  metaTitle: string;
  nfEyebrow: string;
  nfTitle: string;
  nfBody: string;
  nfBack: string;
}
