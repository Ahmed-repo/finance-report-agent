# Finance Report Agent

Investment research tool that generates stock analysis reports using real finance data and any LLM backend.

> **Not financial advice.** Reports are research summaries with source citations and disclaimers.

## Quick Start

```bash
npm install
cp .env.example .env   # edit your keys
npm run dev
```

Visit [localhost:3000](http://localhost:3000).

## Setup

1. **Alpha Vantage API key** — free at [alphavantage.co](https://www.alphavantage.co/)
2. **LLM backend** — any OpenAI-compatible API (Ollama, llama.cpp, OpenAI, etc.)

```env
ALPHA_VANTAGE_API_KEY=your_key_here
LOCAL_LLM_BASE_URL=http://localhost:8033/v1
LOCAL_LLM_MODEL=local-qwen
```

| Variable | Description |
|----------|-------------|
| `ALPHA_VANTAGE_API_KEY` | Alpha Vantage API key |
| `LOCAL_LLM_BASE_URL` | LLM backend URL (Ollama, llama.cpp, OpenAI, ...) |
| `LOCAL_LLM_MODEL` | Model name for report generation |

## Features

- Generate single-stock, comparison, and watchlist reports
- Real finance data from Alpha Vantage with source citations
- Connect to any OpenAI-compatible LLM (local or cloud)
- Markdown export with timestamps and raw data audit trail
- File-based report storage under `data/reports/`

## Tech Stack

TanStack Start · React 19 · TypeScript · Tailwind CSS v4 · Zod · Radix UI

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run preview` | Preview production build |
| `npm run lint` | Lint code |

## License

REPORT_STORAGE_DIR=./data/reports
```

| Variable | Description |
|----------|-------------|
| `ALPHA_VANTAGE_API_KEY` | Your Alpha Vantage API key |
| `LOCAL_LLM_BASE_URL` | Base URL of your LLM backend (OpenAI-compatible). Examples: `http://localhost:11434/v1` (Ollama), `http://localhost:8033/v1` (llama.cpp), `https://api.openai.com/v1` (OpenAI) |
| `LOCAL_LLM_MODEL` | Model name to use for report generation (e.g., `qwen2.5-7b-instruct`, `llama3.1-8b`, `gpt-4o`) |
| `REPORT_STORAGE_DIR` | Directory for storing generated reports (default: `./data/reports`) |

### 3. Set Up Your LLM Backend

This app connects to any OpenAI-compatible API. Choose one of the following options:

**Option A — Local Server (Ollama)**

```bash
ollama serve
ollama pull qwen2.5-7b-instruct
```

Set `LOCAL_LLM_BASE_URL=http://localhost:11434/v1` and `LOCAL_LLM_MODEL=qwen2.5-7b-instruct`.

**Option B — Local Server (llama.cpp)**

```bash
.\llama-server.exe -m .\your-model.gguf --host 127.0.0.1 --port 8033
```

Set `LOCAL_LLM_BASE_URL=http://localhost:8033/v1` and `LOCAL_LLM_MODEL=<your-model-name>`.

**Option C — Cloud Provider (OpenAI)**

Set `LOCAL_LLM_BASE_URL=https://api.openai.com/v1`, `LOCAL_LLM_MODEL=gpt-4o`, and add an API key header as required by your provider.

Verify the connection:

```bash
curl <your-llm-base-url>/models
```

### 4. Run the Development Server

```bash
npm run dev
```

The app will be available at [http://localhost:3000](http://localhost:3000).

## Project Structure

```
finance-report-agent/
├── src/
│   ├── components/          # UI components
│   │   └── ui/              # Shadcn/Radix UI primitives
│   ├── integrations/        # TanStack Query integration
│   ├── lib/                 # Core utilities and services
│   │   ├── alpha-vantage.ts       # Alpha Vantage API client
│   │   ├── alpha-vantage-types.ts # TypeScript types for API responses
│   │   ├── env.ts                 # Environment config validation
│   │   ├── llm-client.ts          # Local LLM client (OpenAI-compatible)
│   │   ├── prompt-builder.ts      # LLM prompt construction
│   │   ├── report-generator.ts    # Report generation orchestration
│   │   ├── report-storage.ts      # File-based report persistence
│   │   └── report-types.ts        # Report data types and schemas
│   ├── routes/              # TanStack Router file-based routes
│   │   ├── index.tsx                # Dashboard (/)
│   │   ├── reports.tsx              # Report list (/reports)
│   │   ├── reports/$reportId.tsx    # Report detail (/reports/:id)
│   │   └── api/generate.tsx         # Report generation API endpoint
│   ├── router.tsx           # Router configuration
│   └── styles.css           # Global styles (Tailwind)
├── data/                    # Report storage directory
├── public/                  # Static assets
├── .env.example             # Environment variable template
└── package.json
```

## Routes

| Route | Description |
|-------|-------------|
| `/` | Dashboard with ticker input, report generation, and status panel |
| `/reports` | List view of saved reports with filters |
| `/reports/:reportId` | Detailed report view with Markdown rendering, ratings, and source data |
| `/api/generate` | API endpoint to trigger report generation |

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the development server on port 3000 |
| `npm run build` | Build for production |
| `npm run preview` | Preview the production build locally |
| `npm run test` | Run tests with Vitest |
| `npm run lint` | Run ESLint |
| `npm run format` | Format code with Prettier and fix ESLint issues |
| `npm run check` | Check formatting without writing |

## Report Types

The app supports three report types:

- **Single-Stock** — Deep analysis of one ticker
- **Comparison** — Side-by-side analysis of multiple tickers
- **Watchlist** — Portfolio-style overview of multiple symbols

Each report includes:
- Executive summary and stance (attractive / expensive / avoid / watchlist)
- Confidence level (low / medium / high)
- Valuation, growth, profitability, debt, cash flow, and momentum analysis
- Per-symbol ratings with reasons
- Source data citations with timestamps
- Raw finance snapshots for auditability

## Rate Limits

Alpha Vantage free tier allows 25 requests/day and 5 requests/minute. The app includes:
- 15-minute caching for each symbol snapshot
- Visible warnings when rate limits are hit
- Missing data shown as "Unavailable" (never fabricated)

## Building for Production

```bash
npm run build
```

The optimized build will be output to the `dist/` directory. Deploy it with any static file server or Node.js host.

## License

This project is licensed under the Apache License 2.0 — see the [LICENSE](LICENSE) file for details.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request. For major changes, please open an issue first to discuss what you would like to change.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Disclaimer

This tool is for research and educational purposes only. It does not provide financial advice. Always do your own due diligence before making investment decisions. The authors are not responsible for any financial losses incurred based on the output of this tool.
