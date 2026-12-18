# Jarvis AI Gateway

This repository contains the GitHub Pages dashboard and a Cloudflare Worker AI gateway.

## Deploy the Worker through Cloudflare's Git integration

1. In Cloudflare, open Workers & Pages and choose Create application → Import a repository.
2. Connect GitHub and select this repository.
3. Configure the Worker deployment to use the repository root and `worker.js` as the entry point (the included `wrangler.toml` already sets this).
4. Use `npm install` as the install command and `npm run deploy` as the deploy command if Cloudflare asks for commands.
5. Add Worker secrets in the Worker settings, not in GitHub:
   - `GEMINI_API_KEY`
   - `GROQ_API_KEY`
6. Keep `ALLOWED_ORIGIN` set to `https://grymredstone.github.io`.

The dashboard is hosted separately on GitHub Pages. The Worker URL is entered in `jarvis.html`.

Never commit provider API keys to this repository.
