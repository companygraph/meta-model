# Example instance

> A fictional company, described in CompanyGraph. Nothing here is real.

Northwind Atelier and Beacon Systems do not exist, and neither do Mira Halvorsen, Tomas Reyes and the agent that holds the Reviewer seat. The content is invented so the shape can be read end to end without anyone's actual client or revenue data being published.

It uses every core type — `identity`, `vision`, `brand`, `profile`, `experience`, `experience-kind`, `achievement-kind`, `skill`, `proficiency-level`, `value`, `source`, `surface`, `strategic-objective`, `strategy`, `kpi`, `seat`, `process`, `phase`, `track`, `product`, `product-kind`, `feature`, `domain`, `concept`, `question`, `question-kind`, `decision`, `decision-kind`, `decision-status`, `rule`, `risk`, `control`, `data-processor`, `processing-activity`, `stored-item` — and, beside core, takes the `organization` pack, whose types are `group`, `group-kind` and `job`, the `landscape` pack, whose types are `system`, `system-kind`, `data-object`, `service` and `environment`, the `requirements` pack, whose types are `use-case`, `requirement`, `requirement-realization` and `use-case-realization`, and the `flow` pack, whose types are `flow`, `step`, `flow-data-object` and `step-kind`. That is what core and the packs ship, not a claim that these types describe a company.

```
identity.md                      Beacon Systems — the company all of this is about
vision.md                        billing nobody has to explain
brand.md                         Beacon — the mark, the colors, the faces and the voice
strategic-objectives/            support-stops-explaining-invoices.md
strategies/                      invoicing-strategy.md
kpis/                            change-lead-time.md, change-fail-rate.md,
                                 review-escapes.md
group-kinds/                     department.md, team.md
groups/                          management.md, engineering.md, product.md,
                                 billing-run-team.md
jobs/                            engineering-lead.md, head-of-product.md,
                                 backend-engineer.md, product-engineer.md
system-kinds/                    service.md, platform.md, saas.md
systems/                         billing-service.md, beacon-cluster.md, invoice-mailer.md
data-objects/                    invoice-record.md
services/                        invoice-feed.md
use-cases/                       download-an-invoice.md, find-an-invoice.md
requirements/                    a-copy-is-the-invoice-as-issued.md
requirement-realizations/        verified.md, built.md, not-started.md
use-case-realizations/           runs-end-to-end.md, main-scenario-runs.md, not-started.md
step-kinds/                      task.md, automated-step.md, start.md, message-received.md,
                                 end.md, message-sent.md
flows/build-a-change/            build-a-change.md
  steps/                         specification-approved.md, write-the-change.md,
                                 run-the-suite.md, review-the-change.md, fix-the-findings.md,
                                 write-the-draft-page.md, read-the-draft-page.md,
                                 change-handed-to-release.md
  flow-data-objects/             specification.md, reviewed-change.md, review-findings.md,
                                 draft-page.md
flows/publish-a-release/         publish-a-release.md
  steps/                         release-requested.md, merge-and-tag-the-release.md,
                                 publish-the-page.md, watch-the-release.md, change-released.md
  flow-data-objects/             released-change.md, published-page.md
flows/credit-a-charge/           credit-a-charge.md
  steps/                         credit-requested.md, check-the-charge.md,
                                 issue-the-credit-note.md, credit-note-sent.md,
                                 request-declined.md
  flow-data-objects/             disputed-invoice.md, credit-note.md
seats/                           backend-engineer.md, reviewer.md
products/                        billing-console.md, invoice-page.md, usage-api.md
product-kinds/                   application.md, page.md, api.md
features/                        billing-run.md, charge-explanation.md, credit-notes.md,
                                 invoice-download.md, pricing-rules.md, usage-reporting.md
domains/                         pricing.md, invoicing.md
concepts/                        contract.md, customer.md, pricing-rule.md, usage-record.md,
                                 invoice.md, invoice-line.md, credit-note.md, billing-period.md
questions/                       how-do-i-find-out-why-a-line-is-on-my-invoice.md,
                                 who-split-billing-out-of-the-monolith.md,
                                 does-beacon-systems-publish-its-revenue.md,
                                 what-is-it-like-to-work-at-beacon-systems.md
question-kinds/                  product.md, company.md
decision-kinds/                  architecture.md, product.md
decision-statuses/               standing.md, revised.md
decisions/                       2022-billing-leaves-the-monolith.md
rules/                           a-change-is-reviewed-before-it-ships.md
risks/                           an-unreviewed-change-reaches-customers.md
controls/                        main-requires-a-review.md,
                                 an-unapproved-merge-is-read-before-it-ships.md
data-processors/                 lantern-mail.md
processing-activities/           invoice-delivery.md
stored-items/                    theme.md
processes/delivery/              delivery.md
  phases/                        specify.md, build.md, release.md
  tracks/                        code.md, docs.md
values/                          say-the-hard-thing.md, craftsmanship.md
sources/                         local.md, google-workspace.md
surfaces/                        partner-directory.md, beacon-systems-website.md
skills/                          java-programming.md, domain-driven-design.md,
                                 product-discovery.md
proficiency-levels/              familiar.md, competent.md, proficient.md, expert.md
experience-kinds/                community.md, education.md, project.md, role.md
achievement-kinds/               decisions.md, delivery.md, sharing.md, results.md
profiles/mira-halvorsen/         mira-halvorsen.md
  experiences/                   2018-northwind-atelier.md, 2022-beacon-systems.md
profiles/tomas-reyes/            tomas-reyes.md
  experiences/                   2019-northwind-atelier.md, 2021-orbit-conference.md,
                                 2022-beacon-systems.md
profiles/ai-agent/               ai-agent.md — an agent, holding the Reviewer seat
  experiences/                   empty
```

`profiles/` is a folder of folders because a profile owns its experiences. `skills/` is a folder of files because nothing owns a skill. `identity.md`, `vision.md` and `brand.md` are files directly in the container because a company has one of each: the filesystem carries the cardinality, so no rule has to state it (R6, R13).

Everything here sits under `model/`. What an instance keeps beside it — the vendored `meta/`, its tooling, its working documents — is not content and is never walked as content.

There are no schemas here. This instance is read beside `core/`, `packs/organization/`, `packs/landscape/`, `packs/requirements/` and `packs/flow/` and is written against the schemas there — one copy, which cannot drift from a second. An adopter who takes `core/` away has no such neighbor and keeps a copy; where is theirs to decide, so long as it is not inside a folder named for a type.
