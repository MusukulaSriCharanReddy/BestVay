# Security

## Reporting a problem

If you find a security issue in BestVay, please report it privately. Use GitHub's **Report a vulnerability** button on the [Security tab](https://github.com/MusukulaSriCharanReddy/BestVay/security) of this repo. Don't put the details in a public issue. If the button isn't there, open an issue that only asks for a private contact, with no details.

Please include what you found, how to reproduce it, and what it could affect. You should hear back within a week.

## What BestVay stores

- BestVay has no accounts, logins or database.
- Recent trips and saved offline trips stay in your own browser (`localStorage`). They are never sent to a server.
- Your location is used only if you tap "Use my current location", and only to fill in the From field.
- API keys (Google Maps, Gemini) are read from environment variables and never committed. `.env.local` is in `.gitignore`.
