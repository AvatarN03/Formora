# Formora

<p align="center">
  <strong>Build forms people actually finish.</strong><br />
  A visual form workspace for designing, publishing, protecting, and analyzing forms in one place.
</p>

<p align="center">
  <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16.3.5-111317?style=flat-square&logo=next.js&logoColor=ffffff" alt="Next.js 16.3.5" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=ffffff" alt="TypeScript 5" /></a>
  <a href="https://www.prisma.io/"><img src="https://img.shields.io/badge/Prisma-7.10-5A67D8?style=flat-square&logo=prisma&logoColor=ffffff" alt="Prisma 7.10" /></a>
  <a href="https://clerk.com/"><img src="https://img.shields.io/badge/Auth-Clerk-6C47FF?style=flat-square" alt="Clerk authentication" /></a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/hero-dark.png" />
    <img src="./public/hero.png" alt="Formora landing page and interactive form builder showcase" width="100%" />
  </picture>
</p>

Formora is a focused form-building and response management platform designed around completion, clarity, and control. Create forms on a visual drag-and-drop canvas, preview the exact respondent experience, publish with granular lifecycle and submission rules, and review structured analytics as responses arrive.

---

## Core Capabilities

### Visual Form Builder
- **Drag-and-drop composition** — Arrange, reorder, and configure elements directly on an interactive canvas with instant property editing and unsaved-change protection.
- **17 field and layout blocks** — Text, Textarea, Email, Phone, URL, Number, Date Picker, Select, Radio, Checkbox, and Star Rating, alongside H1, H2, Label, Paragraph, Separator, and Spacer blocks.
- **Built-in validation & previews** — Configure required rules, bounds, and patterns per field, and test the live respondent view before publishing.

### Workspace Console
<p align="center">
  <img src="./public/console.png" alt="Formora console showing aggregate performance metrics and the searchable forms library" width="100%" />
</p>

- **Performance overview** — Track total forms, visits, submission rate, and bounce rate across your workspace at a glance.
- **Forms library** — Filter by `All`, `Live`, `Expired`, or `Drafts`, search forms quickly, duplicate existing layouts, or jump straight into editing and analytics.

### Publishing, Lifecycle & Protection
- **One-click sharing** — Publish any form to generate a clean, responsive public link with no respondent sign-in required.
- **Automatic expiration** — Keep forms open indefinitely or schedule automatic cutoffs (`7 days`, `1 month`, `7 months`, or a custom date and time).
- **Response policies & rate limiting** — Enforce `One per browser`, `One per IP`, or `Unlimited` submissions per form, backed by configurable hourly rate limits.

### Response Analytics & Export
- **Overview & trends** — Monitor submission activity over customizable time windows alongside completion and bounce metrics.
- **Question-level insights** — Inspect choice distributions and response summaries for every field, including historical fields retained from earlier versions.
- **Submission viewer & exports** — Inspect individual submissions in detail and download full response datasets as CSV or Excel (`.xls`).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router) & React 19 |
| Language | TypeScript 5 |
| Authentication | Clerk |
| Database | PostgreSQL with Prisma ORM 7 (`@prisma/adapter-pg`) |
| Builder & Forms | `@dnd-kit/react`, React Hook Form, Zod |
| Styling & UI | Tailwind CSS 4, Base UI / shadcn primitives, Lucide Icons |

---

## License

This project is licensed under the [MIT License](https://opensource.org/licenses/MIT).
