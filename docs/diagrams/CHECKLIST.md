# Diagram checklist

E = essential, S = supporting. "Private" plates are built into the internal build only.

## Product
| Line | Decision | Plate |
|---|---|---|
| One-page overview | E | overview |
| People and use cases, user journey | E | journey |
| Information architecture, every screen | E | screens |
| Wireframes and navigation | S | wireframes |
| Feature map with status, traceability | E | claims |
| Loading, empty, error states | E | wireframes, failures |

## High-level design
| Line | Decision | Plate |
|---|---|---|
| System landscape | Skip: one system | |
| C4 context | E | context |
| C4 containers, main request and data paths | E | containers |
| Deployment | E | deployment |

## Low-level design
| Line | Decision | Plate |
|---|---|---|
| Components of the API | E | backend |
| Layering rules | Skip: no layering rule is written or enforced | |
| Domain model and types | S | domain |
| Business rules and algorithm | E | weights, score |
| State machines | S: only the API key changes state | apikey |
| Client state and caching | S | lifecycle |
| Dependencies | S | repo |

## Behaviour
| Line | Decision | Plate |
|---|---|---|
| Verify, popup, playground, sign-in sequences | E | heartbeat, popup, playground, signin |
| Upload | E: audio upload for speech to text | playground |
| Token refresh, payment, account deletion | Skip: none exists | |
| Swimlane | S | swimlane |
| Jobs, queues, events, notifications | Skip: none exists | |
| Errors, retries, timeouts, concurrency | E: there are no retries, and the plate says so | failures |

## Data
| Line | Decision | Plate |
|---|---|---|
| ER | E | er |
| Data flow | E | dataflow |
| Lifecycle, retention, deletion, search, caching | S | lifecycle |
| Classification and privacy | Private | |
| Migrations, seeds, import, export | Skip: tables are created at start-up; no migrations | environments |

## API and integrations
| Line | Decision | Plate |
|---|---|---|
| API surface and endpoints | E | endpoints |
| Integrations: sent, received, when down | E | integrations |
| Realtime and webhooks | Skip: none in code | claims |

## Security
| Line | Decision | Plate |
|---|---|---|
| Authentication flow | E | signin |
| Role matrix, threat model, secrets, abuse | Private | |

## Operations
| Line | Decision | Plate |
|---|---|---|
| Environments and configuration | S | environments |
| Network | Skip: two managed hosts, shown on deployment | deployment |
| CI/CD, release | E | release |
| Observability, backup, recovery, scaling, single points of failure | Private | |

## Quality and team
| Line | Decision | Plate |
|---|---|---|
| Tests and coverage | E | quality |
| Performance targets, accessibility, localisation | Skip: none stated in the code; English only | |
| Design system | S: shown as part of the product's look in SIGNATURE.md | |
| Repo map | S | repo |
| Contribution guide | Skip: none exists | |
| Roadmap and decisions | S | claims, history |

## Present in this project
| Line | Decision | Plate |
|---|---|---|
| AI calls and guardrails | E | heartbeat, failures |
| Retrieval | E | weights |
| Admin role and per-user keys and logs | S | screens, signin |
| Product analytics, billing, flags, offline, hardware | Skip: none in code | |
