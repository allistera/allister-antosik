export const projects = [
  {
    name: 'monzo-mcp',
    description: [
      "Exposes Monzo's API to MCP clients (Claude Desktop, etc.) over stdio. Authenticates via OAuth 2.0 and persists refresh tokens locally so the server can renew access tokens automatically.",
      'This can run in either read-only (default) or write mode, allowing users to list transactions or move money into or out of a pot (deposit / withdraw).',
    ],
    url: 'https://github.com/allistera/monzo-mcp',
    language: 'TypeScript',
  },
  {
    name: 'daily-news',
    description: [
      'A small Python service that assembles a daily email newsletter from a set of sources and delivers it with Resend. It runs every morning via GitHub Actions (and can be triggered manually).',
      "Each source returns the previous day's top items. These are rendered into a Hacker News-style HTML template, and the result is emailed.",
    ],
    url: 'https://github.com/allistera/daily-news',
    language: 'Python',
  },
  {
    name: 'pyscrypt-manager',
    description: [
      'A Home Assistant interface and custom Lovelace card to list, configure, and run pyScripts without leaving Home Assistant.',
    ],
    url: 'https://github.com/allistera/pyscrypt-manager',
    language: 'Python',
  },
  {
    name: 'github-smash',
    description: [
      'Fed up of having hundreds of GitHub repositories from crazy experiments and side projects that went nowhere? This GitHub Action will delete all your repositories in one go, leaving only the ones you want to keep.',
      'It can also delete forks, archived repos, and repos with a certain prefix or suffix.',
    ],
    url: 'https://github.com/allistera/github-smash',
    language: 'GitHub Actions, YAML',
  },
  {
    name: 'Bookmark-AI',
    description: [
      'A Chrome extension that uses AI to automatically save, categorize, and organize your bookmarks into your own hierarchical folder structure.',
      'It also provides Self-Healing Health Checks: scan, identify, and bulk-resolve dead links, redirects, changed page titles, stale content, and offline domains.',
    ],
    sourceLabel: 'Source and releases',
    url: 'https://github.com/allistera/Bookmark-AI',
    language: 'JavaScript',
  },
  {
    name: 'Githup',
    description: [
      'A Python command-line tool that uses a pool of Claude Agent SDK workers to maintain multiple GitHub repositories in parallel. For each repository it updates compatible dependencies and lockfiles, remediates Dependabot alerts where possible, then opens a pull request rather than touching the default branch.',
      'By default it waits for PR CI checks and asks the worker to fix failures. Dry-run mode gives an analysis-only preview.',
    ],
    url: 'https://github.com/allistera/githup',
    language: 'Python',
  },
] as const;
