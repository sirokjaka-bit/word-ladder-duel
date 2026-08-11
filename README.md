# Word Ladder Duel

A small browser word game: change one letter at a time to climb from a start word to a target word, in as few moves as possible.

## Play

No build step or server required — just open `index.html` in a browser.

## How it works

- **Daily Puzzle** — everyone gets the same start/target pair for the day (deterministically picked from the puzzle list by date), plus a streak counter for solving on consecutive days.
- **Practice** — pick any puzzle from the list and play it as many times as you like.
- Each guess must be a valid word from the built-in dictionary, exactly one letter different from your previous word, and not already used in the current chain.
- Use **Hint** to auto-fill the next optimal step if you get stuck (counted separately from your move total).
- Progress and streaks are saved in `localStorage`, so they persist between visits in the same browser.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure and layout |
| `style.css` | Styling and light/dark theme support |
| `script.js` | Game logic (word-ladder BFS solver, state, rendering, persistence) |
| `words.js` | Word dictionary and curated start/target puzzles |
