# Jira Test Plan Generator

AI-powered test plan generator that connects to your Jira Cloud instance, fetches ticket data, and uses OpenAI to create comprehensive test plans with impacted test areas and scenarios.

## Features

- **Jira Cloud Integration** -- Fetch multiple tickets at once with full details (description, comments, linked issues)
- **AI Test Plan Generation** -- Uses GPT-4o-mini to analyze tickets and generate structured test plans
- **Impact Areas** -- Identifies which modules/features are affected and why
- **Test Scenarios** -- Concrete test cases with steps, expected results, and priority
- **Linked Tickets** -- Shows related tickets with direct Jira links for reference
- **Export** -- Copy as Markdown or download as .md file

## Deploy to Vercel

1. Push this repo to GitHub
2. Import it in [Vercel](https://vercel.com/new)
3. Deploy -- no environment variables needed (keys are entered in the UI)

## Local Development

```bash
npm install
npm run dev
```

This uses `vercel dev` to run the Vite frontend and serverless functions together.

Open http://localhost:3000 (or the port shown in terminal).

## How to Use

1. Enter your Jira domain (e.g. `vdbapp.atlassian.net`)
2. Enter your Jira email and API token ([generate here](https://id.atlassian.com/manage-profile/security/api-tokens))
3. Enter your OpenAI API key ([get one here](https://platform.openai.com/api-keys))
4. Click "Test Connection" then "Save"
5. Paste ticket keys (e.g. `VDB-123, VDB-456`)
6. Click "Analyze" to fetch tickets
7. Click "Generate AI Test Plan"
8. Copy/download the test plan

## Project Structure

```
├── api/
│   ├── jira.ts          # Serverless: Jira proxy (bypasses CORS)
│   └── generate.ts      # Serverless: OpenAI test plan generation
├── src/
│   ├── components/
│   │   ├── JiraConfig.tsx    # Config form (Jira + OpenAI keys)
│   │   ├── TicketInput.tsx   # Multi-ticket input
│   │   ├── TestPlan.tsx      # Ticket table + AI test plan display
│   │   └── ui/               # shadcn/ui components
│   ├── lib/
│   │   ├── api.ts            # API client (Jira + OpenAI)
│   │   └── utils.ts
│   ├── App.tsx
│   └── main.tsx
├── vercel.json
├── vite.config.ts
└── package.json
```
