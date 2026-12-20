# Level-Up

A winter-break growth navigator for students. Share your current profile (public GitHub username, resume PDF, or pasted text) and a target person or career role, and Level-Up builds a prerequisite-aware learning roadmap, recommends hands-on projects, and tracks your progress.

**Live app:** [https://level-up.amplify.app](https://level-up.amplify.app)

## What it does

- **Profile ingestion:** Extracts structured skills with evidence from pasted text, PDF resumes (`unpdf`), or public GitHub profiles, enhanced with **Amazon Bedrock (Nova Lite)** while keeping deterministic rule-based matching as the baseline.
- **Skill comparison & dependency graph:** Compares your skills against a target profile or role model (AI/ML Engineer, Frontend Developer, Cloud Engineer) and visualises prerequisites in an interactive graph.
- **Winter-break roadmap:** Orders topics respecting prerequisites, recommends starter and finale projects, and lets you swap difficult topics for smaller steps.
- **Progress tracking & persistence:** Mark topics `Not started`, `Learning`, `Practised`, or `Done`, complete projects to unlock dependent skills, and save your plan privately in **Amazon DynamoDB** (with uploaded PDFs in a private **Amazon S3** bucket and a one-click **Delete my data** option).

## Architecture

- **Frontend & API routes:** Next.js 16 (App Router, React 19, Tailwind CSS) hosted on **AWS Amplify**
- **Database:** **Amazon DynamoDB** (`levelup-plans`, on-demand billing, 180-day TTL)
- **File storage:** **Amazon S3** (private, encrypted, 30-day lifecycle expiry for uploaded PDFs)
- **AI extraction:** **Amazon Bedrock** (`amazon.nova-lite-v1:0`)

## Local setup

```bash
npm install
cp .env.example .env.local
# Add your AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and a unique LEVELUP_BUCKET_NAME
npm run aws:setup
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Without `.env.local`, the app still runs locally using browser session storage and rule-based extraction.

## Tests & build

```bash
npm test
npm run build
```
