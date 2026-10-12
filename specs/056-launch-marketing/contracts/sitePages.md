# Contract: site pages, footer and sitemap

| Page          | Title (`<title>`)                      | Holds                                                                                                                     |
| ------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `/partners`   | Programa de parceiros · Redzone Boss   | who it is for; what the partner gets; what is asked; the rules; how the partner link works; media kit; form               |
| `/supporters` | Apoiadores · Redzone Boss              | the supporters, or the empty state with a link to `/partners`                                                             |
| `/privacy`    | Política de privacidade · Redzone Boss | controller and contact; data per form; analytics tools; purposes; legal basis; retention; rights; withdrawal; last update |

- Each page has a description and its canonical address.
- Addresses are in English; the text is in Portuguese.
- **Header and footer**: on every site page, from one shared frame (`components/siteFrame/`).
- **Footer**: links to Parceiros, Apoiadores and Privacidade, a "Contato" link that opens an email
  to the project, and the WhatsApp Channel and Discord links when configured.
- **Header**: anchors point to the home page sections (`/#preview`, `/#features`, `/#faq`,
  `/#signup`).
- **FAQ**: the last question, "Como falo com vocês?", links to an email to the project.
- **Sign-up**: the legal line links to `/privacy`.
- **Sitemap**: `/`, `/partners`, `/supporters`, `/privacy`.
- **Words never used** on these pages: NFL, AFC, NFC, Super Bowl, any real team, player or stadium,
  any price.
