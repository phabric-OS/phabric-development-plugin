# Pathway — per-stage identifiers

Snapshot of the `pathway` blocks in the master repo's `environments.json`
(`tka-sol-master/environments.json`, environment set **SCX AER**). **That file is the source of
truth** — re-read it when it is available, because connector API names change if the connector is
re-imported. None of these values is a secret; API keys are never recorded anywhere in a project
(PATHWAY.md rule 3).

## Shared across stages

| Thing | Value |
| --- | --- |
| Connector display name | `SCX Pathway Tickets` |
| Connection reference (logical name) | `tmx_SCXPathwayTicketsGeneral` — same in every stage |
| Connection reference display name | `SCX Pathway Tickets - General` |
| Owning solution | `SCX_AER_US_CustomConnectors` — DEV id `641fc4d6-cdbd-f111-aaae-70a8a5665c6c` (unmanaged); managed in TEST/PROD |
| Ticket API base URL | `https://scxpathway.com/api` (the connector's backend URL — never in app code) |

## DEV (`84d1ad23-5b47-ee41-a402-6384ea95004f`, `https://iomtkadev.crm4.dynamics.com`)

| Key in `dev.pathway` | Value |
| --- | --- |
| `apiName` | `shared_new-5fscx-20pathway-20tickets-5fd1d702342e5e5d6b` |
| `dataSource` | `new_5fscx_20pathway_20tickets_5fd1d702342e5e5d6b` |
| `connection` | `c5cce14c167f4a77a94defd9448e606e` |
| `connectionReferenceId` | `896d42ac-59be-f111-aaae-0022488c03b1` |

`sharedConnectionId` for the `power.config.json` block:

```
/providers/Microsoft.PowerApps/apis/shared_new-5fscx-20pathway-20tickets-5fd1d702342e5e5d6b/connections/c5cce14c167f4a77a94defd9448e606e
```

## TEST (`8fca428f-a2da-eb33-ac62-034ea6409c4f`, `https://iomtkastaging.crm4.dynamics.com`)

| Key | Value |
| --- | --- |
| `apiName` | `shared_new-5fscx-20pathway-20tickets-5fc939887a35cad8bd` |

## PROD (`e65315ef-7e04-e529-8b06-70df9cb9ec45`, `https://iomtka.crm4.dynamics.com`)

| Key | Value |
| --- | --- |
| `apiName` | `shared_new-5fscx-20pathway-20tickets-5f6096d2b82708817a` |

TEST and PROD record only the API name: the reference is pre-bound there, so nothing is mapped at
import and `deployment-settings/{test,prod}.json` carry no Pathway entry.

## Ticket types offered in-app

| Type | `ticketTypeId` | Required question `fieldId` |
| --- | --- | --- |
| Change Request (`cr`) | `23173570-1bbb-f011-bbd2-7c1e5235aa84` | `851bed23-1cbb-f011-bbd2-7ced8d3fa05e` |
| Solution Support (`ss`) | `d44582c8-1bbb-f011-bbd2-7ced8d3fa05e` | `d8f9ea42-1cbb-f011-bbd2-7ced8d3fa05e` |
