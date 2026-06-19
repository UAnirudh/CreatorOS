# CreatorOS

**The Audience Relationship Operating System for Creators.**

CreatorOS helps creators remember, understand, and build relationships with their audience at scale. Every audience interaction becomes part of a growing Audience Graph — the core asset that powers audience intelligence.

## What CreatorOS Does

- **Unified Audience Memory** — Every comment, DM, email, and mention is tracked and attributed to a single audience member profile across platforms.
- **Relationship Scoring** — Automatically scores audience members (0-100) and categorizes them into tiers: Casual Viewer, Engaged Supporter, Core Community, Superfan.
- **AI Memory Engine** — Continuously builds and updates memory profiles for each audience member based on their interactions.
- **Semantic Search** — Ask natural language questions like "Who are my top supporters interested in robotics?" using pgvector embeddings.
- **AI Reply Assistant** — Generates personalized reply suggestions based on audience memory and interaction history.
- **Daily Insights** — AI-generated recommendations about unresponded messages, growth trends, and engagement patterns.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16, TypeScript, Tailwind CSS v4, shadcn/ui |
| Backend | Next.js API Routes |
| Database | PostgreSQL + pgvector |
| ORM | Prisma |
| Auth | NextAuth v5 (Google OAuth + Email/Password) |
| AI | OpenAI-compatible APIs |
| Deployment | Railway (Docker) |

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 15+ with pgvector extension
- OpenAI API key (for AI features)

### Setup

```bash
git clone https://github.com/yourusername/creatoros.git
cd creatoros
npm install
cp .env.example .env
# Edit .env with your database URL, auth secrets, and API keys
npm run db:generate
npm run db:push
npm run db:seed    # optional demo data
npm run dev
```

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `AUTH_SECRET` | NextAuth secret (`openssl rand -base64 32`) | Yes |
| `AUTH_GOOGLE_ID` | Google OAuth client ID | For Google login |
| `AUTH_GOOGLE_SECRET` | Google OAuth client secret | For Google login |
| `OPENAI_API_KEY` | OpenAI API key | For AI features |
| `REDIS_URL` | Redis connection string | Optional |

## Deploy to Railway

1. Create a new project on [Railway](https://railway.com)
2. Add a PostgreSQL service
3. Connect your GitHub repository
4. Set environment variables in Railway dashboard
5. Deploy

The included `Dockerfile` and `railway.toml` handle the rest. Migrations run automatically on startup.

## License

Private — All rights reserved.
