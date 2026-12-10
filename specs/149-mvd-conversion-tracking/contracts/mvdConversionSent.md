# Contract: the `mvd_conversion_sent` event and its chart

## Event

| Field      | Value                                                                                  |
| ---------- | -------------------------------------------------------------------------------------- |
| Name       | `mvd_conversion_sent`                                                                  |
| Source     | `browser`                                                                              |
| Properties | none (`NoProperties`); no id, no email, no UTMs                                        |
| Sent       | once, from `MvdConversion`, when the script with `data-evento="cadastro"` fires `load` |
| Not sent   | when the script is blocked or fails, with the key unset, with GPC, or with no kept id  |
| Sent by    | `trackEvent('mvd_conversion_sent')` only (`noRawCapture.test.ts` stays green)          |

`lib/analytics/eventProperties.ts`, in `BrowserEventProperties`:

```ts
mvd_conversion_sent: NoProperties;
```

`lib/analytics/eventCatalog.ts`:

```ts
mvd_conversion_sent: {
  source: 'browser',
  description:
    'The browser sent a sign-up conversion to mamãe virei dev for a new account that came from its listing',
},
```

## Chart

On `ACQUISITION_DASHBOARD` (`lib/analytics/dashboards/acquisitionDashboard.ts`), placed right after
`accounts_created_by_method`:

```ts
trendsChart(
  {
    key: 'mvd_conversions_sent',
    name: 'Cadastros avisados ao mamãe virei dev',
    description:
      'Cadastros que o navegador avisou ao mamãe virei dev, por dia, ao lado das contas criadas. A diferença é um bloqueador ou um cadastro em outro aparelho.',
  },
  {
    series: [
      { event: 'account_created', label: 'Contas criadas' },
      { event: 'mvd_conversion_sent', label: 'Avisados ao mamãe virei dev' },
    ],
  }
),
```

Daily line trends, last 30 days, like its neighbours. `filterTestAccounts` is set by `trendsChart`.
The count in Hermes is read in its panel.

## What must stay true

- `catalogCoverage.test.ts` passes: the event is charted, so no `offDashboard` reason.
- `acquisitionDashboard.test.ts`: the season-card charts are still the last three, in order; the new
  chart holds the two series above.
- `existingDashboards.test.ts` snapshot: only the acquisition entry changes, by the new chart.
- After the merge, `/finish-issue` runs `/sync-dashboards`.
