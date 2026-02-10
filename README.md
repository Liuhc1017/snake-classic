# Classic Snake

A browser-based classic Snake game built with plain HTML5 canvas and JavaScript.

## Run locally

From this folder:

```bash
python3 -m http.server 5173
```

Then open `http://localhost:5173`.

## Controls

- Arrow keys / WASD: move
- `P` or `Space`: pause/resume
- `Enter`: start/restart
- `F`: toggle fullscreen
- `Esc`: exit fullscreen

## Notes for automated testing

The game exposes:

- `window.render_game_to_text()`
- `window.advanceTime(ms)`

These hooks support deterministic Playwright-based validation.
