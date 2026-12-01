# What AI engineering employers ask candidates to do

Reviewed 1 December 2026. Use the posting sample to decide which skills deserve a closer look. Use the individual job descriptions to decide what a learner should be able to demonstrate.

## Breadth of demand in the US sample

SkillMap's AI Engineer query read 68 US postings from 13 employers. Seventeen of 20 configured boards responded. Two matching descriptions were skipped by the request budget. Each posting contributes at most one mention per skill. The employer column counts distinct companies mentioning the skill.

| Skill | Postings mentioning it | Employers mentioning it |
|---|---:|---:|
| Machine Learning | 49 of 68 | 11 of 13 |
| Python | 46 of 68 | 12 of 13 |
| LLMs | 46 of 68 | 12 of 13 |
| PyTorch | 23 of 68 | 8 of 13 |
| Monitoring & Observability | 18 of 68 | 7 of 13 |
| Retrieval-augmented generation (RAG) | 16 of 68 | 6 of 13 |
| Fine-tuning LLMs | 15 of 68 | 4 of 13 |
| Apache Spark | 14 of 68 | 6 of 13 |
| Databricks | 14 of 68 | 2 of 13 |

Python is a sensible starting point for this sample. A learner choosing between Spark and Databricks sees why the employer count matters: the same number of postings mentioned each, but the Spark mentions were spread across three times as many companies. A company name can also appear in an employer's own description. Inspect the linked posting before treating a mention as a qualification. [Stripe AI Engineer](https://boards.greenhouse.io/stripe/jobs/8144196) · [Databricks AI Engineer](https://boards.greenhouse.io/databricks/jobs/8546367002)

The query matches AI and ML engineering titles and uses the app's US location filter. It samples curated Greenhouse and Lever boards, interleaves employers, caps each at 15 postings, and matches canonical terms in titles and descriptions. These are descriptive counts from one run. They cannot establish growth, seniority-specific demand, or whether an employer requires every listed tool. See the [board list](../server/market/boards.js), [matching rules](../server/market/filters.js), and [sample aggregation](../server/market/service.js).

## What the work looks like

These deliberately selected roles illustrate different deliverables. They are a separate qualitative review and do not enter the counts above.

| Role | Employer evidence | Suggested portfolio checkpoint |
|---|---|---|
| Applied AI engineer | Guidepoint asks engineers to ground answers in internal material, build Python APIs, and track answer quality alongside cost and latency. [Guidepoint job description](https://job-boards.greenhouse.io/guidepoint/jobs/8919458002) | Index ten public documents. For ten questions, save the retrieved passage and answer. Flag unsupported claims, then repeat after changing retrieval. |
| Evaluation engineer | OpenAI describes building representative datasets, judging source quality, and calibrating automated graders against expert judgments. [OpenAI job description](https://openai.com/careers/product-evals-engineer-chatgpt-learning-san-francisco/) | Label 20 examples against a written rubric. Run two prompt versions on the same set and inspect where automated and human judgments disagree. |
| AI data engineer | Dun & Bradstreet describes owning ingestion, validation, entity matching, drift checks, and human review of uncertain cases. [Dun & Bradstreet job description](https://jobs.lever.co/dnb/2016057f-4795-4a0f-9a3d-3f9132594252) | Build a small ingestion pipeline. Introduce a duplicate, a missing ID, and a conflicting record. Show the disposition of each and verify a rerun produces the same output. |
| AI platform engineer | Parallel Wireless describes versioned evaluation data, access-aware retrieval, rollback, and service telemetry. [Parallel Wireless job description](https://jobs.lever.co/parallelwireless/d7aa019c-1a8b-49dd-8a3d-d5f801198dc9) | Replay 50 sample requests across two configurations. Report failures, p95 latency, and cost per successful task. State which configuration to release and why. |

The exercise sizes are suggested practice targets. Employers did not specify those numbers. The same distinction applies in the planner: a measured ticket carries posting evidence, while its checkpoint is a suggested way to demonstrate the skill.
