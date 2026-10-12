# Contract: campaign capture and the sign-up's origin

## Reading (any site page)

| Parameter                                                 | Kept when                               |
| --------------------------------------------------------- | --------------------------------------- |
| `ref`                                                     | lowercased, matches `^[a-z0-9-]{2,40}$` |
| `utm_source`, `utm_medium`, `utm_campaign`, `utm_content` | trimmed, 1–100 characters               |

- A page opened with at least one kept value replaces the visit's campaign; a page with none leaves
  it alone.
- Invalid values are dropped silently.

## Sending

`POST /api/signup` and `POST /api/partners` accept, besides their own fields, the optional `ref`,
`utmSource`, `utmMedium`, `utmCampaign` and `utmContent`. The server applies the same rules and
drops what fails them.

## Recording

| Request                                                    | `source`         | `utm_medium` / `utm_campaign` / `utm_content` |
| ---------------------------------------------------------- | ---------------- | --------------------------------------------- |
| `ref=quarta-pra-uma`                                       | `quarta-pra-uma` | as sent, or null                              |
| `utmSource=x`, `utmMedium=social`, `utmCampaign=beta-2026` | `x`              | `social` / `beta-2026` / null                 |
| `ref=quarta-pra-uma`, `utmSource=x`                        | `quarta-pra-uma` | as sent                                       |
| nothing                                                    | `website`        | null                                          |
| `ref=Bad Ref!`                                             | `website`        | null                                          |
