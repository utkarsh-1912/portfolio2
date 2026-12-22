# Exchange theme

The third appearance option, after Light and Dark. The header button cycles **Light → Dark → Exchange → Light**; `theme exchange` in the terminal turns it on too.

It uses the same pages, layout and components as the other themes. Only three things differ:

- **Palette:** navy and amber tokens in `src/app/exchange.css`.
- **Hero visual:** a simulated order book (`src/components/exchange/market-demo.tsx`) replaces the chrome mark. It replays a deterministic synthetic feed, not live market data. The code is only downloaded while the theme is on, and with reduced motion it waits for Play or Step.
- **Greeting:** ನಮಸ್ಕಾರ (Kannada) instead of "Hi".

## Working on it

- Style components with the shared tokens (`bg-card`, `text-primary`, …) and they work in all three themes. Avoid Exchange-only copies of sections.
- `.exchange-only` and `.standard-only` swap an element between Exchange and the other two themes. Only the hero uses them.
- The choice is saved as `utkristi-experience`. Turning Exchange on also sets the saved theme to dark, so dark-only styles apply.
- The admin and login always use Light or Dark.
