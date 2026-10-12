# Contract: `POST /api/partners`

## Request (JSON)

| Field        | Rule                                                                |
| ------------ | ------------------------------------------------------------------- |
| `name`       | 2–100 characters, letters and spaces (the sign-up's rule)           |
| `email`      | valid, up to 255                                                    |
| `profileUrl` | `http(s)` address, up to 300                                        |
| `platform`   | `x`, `instagram`, `youtube`, `tiktok`, `twitch`, `podcast`, `outra` |
| `audience`   | `ate-1k`, `1k-10k`, `10k-50k`, `50k-mais`                           |
| `message`    | optional, up to 1,000                                               |
| `consent`    | must be `true`                                                      |
| `website`    | honeypot: must be empty                                             |
| campaign     | optional, see [campaignCapture.md](campaignCapture.md)              |

## Responses

| Case                             | Status | Body                                                     | Stored |
| -------------------------------- | ------ | -------------------------------------------------------- | ------ |
| valid                            | 200    | `{ success: true }`                                      | yes    |
| email already applied            | 200    | `{ success: true }`                                      | no     |
| honeypot filled                  | 200    | `{ success: true }`                                      | no     |
| invalid field or consent missing | 400    | `{ error, details: [{ field, message }] }` in Portuguese | no     |
| too many requests                | 429    | `{ error }`, with `Retry-After`                          | no     |
| database failure                 | 500    | `{ error }`                                              | no     |
