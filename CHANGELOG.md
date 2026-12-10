# Changelog

## 1.5.0 (unreleased)

- Runs are remembered: after Deck restarts, each is back in the sidebar and the Scripts panel,
  stopped, with Run again and Close.
- A run's sidebar row shows its framework's icon (Next, Nuxt, Astro, Angular, Gatsby, Expo,
  Svelte, Vue, React or Vite), else its package manager's, from the Editor's icon theme. An older
  Deck keeps the green tile.
- What its tools say names Deck's terminal tools without the `deck_` prefix (`term_read`). Needs
  Deck 1.24.0.

## 1.4.0 (2026-11-27)

- A script's run shows under its project in Deck's workspace sidebar, with its address while it
  serves. A click opens its log; a right-click opens it in the browser, restarts or stops it, or
  runs it again once it has ended. Needs Deck 1.20.0.
- Only a server's own address shows as a chip, a long log opens fast, and the run bar's icons
  match the Flutter plugin's sizes.

## 1.3.0 (2026-11-12)

- In a project with several folders (Deck 1.17.3), Scripts lists the packages of every folder, named by the folder.

## 1.2.1 (2026-11-09)

- With many dev-server addresses in the run bar, Restart, Stop and Run stay at its end instead of
  scrolling out of view with them.

## 1.2.0 (2026-11-01)

- Runs on Linux: scripts start without cmd /C and their processes are found by name. Needs Deck 1.15.0.

## 1.1.2 (2026-10-30)

- A licence, this changelog, a README rewritten with a screenshot, and the permissions it uses
  declared. Built from its own lockfile.

## 1.1.1 (2026-10-25)

- One date/number formatter per list, not one per row

## 1.1.0 (2026-10-18)

- The first version in Deck's plugin registry.
