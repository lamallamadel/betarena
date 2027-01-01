# BetArena Cloud Functions

## Environment Setup

### Local Development

1. To sync real matches locally, create `functions/.secret.local` (ignored by git) with `SPORTS_API_KEY=...`. Everything else works without it.
2. Run the emulator: `npm run serve`

### Production

See "API-Football key" in [../DEPLOYMENT.md](../DEPLOYMENT.md).

## Available Scripts

- `npm run build` - Compile TypeScript to JavaScript
- `npm run serve` - Build and run Firebase emulators
- `npm run deploy` - Deploy functions to Firebase
- `npm run logs` - View function logs

## Required Environment Variables

| Variable | Description | Required | Validation |
|----------|-------------|----------|------------|
| `SPORTS_API_KEY` | API key from api-football.com | Yes | Runtime check in `src/sportsapi.ts` |

It is a Firebase secret, checked at the first API call.

Get your API key: https://dashboard.api-football.com/ (free tier: 100 requests/day)

## Security Notes

- Never commit `.env` files to version control
- Use Firebase Secrets Manager for production deployments
- Rotate API keys regularly
- Monitor API usage to detect unauthorized access
- All environment variables are validated at runtime to prevent silent failures

## Troubleshooting

### "Clé API-Football absente"

See "API-Football key" in [../DEPLOYMENT.md](../DEPLOYMENT.md).

See [../ENV_SETUP.md](../ENV_SETUP.md) for detailed troubleshooting.
