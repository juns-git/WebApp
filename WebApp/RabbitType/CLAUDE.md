# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**한글 토끼 타이핑 게임** — A Korean (Hangul) typing practice game built with React 18 + TypeScript + Vite.

## Commands

```bash
npm run dev       # start Vite dev server
npm run build     # production build
npm run preview   # preview production build locally
```

No test runner or linter is configured.

## Architecture

The entire game lives in two source files:

- [src/App.tsx](src/App.tsx) — all game logic and UI (~490 lines, single component)
- [src/styles.css](src/styles.css) — all styling (no component-level CSS)

Assets: `src/assets/1.png` through `10.png` — ten bunny images representing weight states from thin (1) to fat (10).

### Core data structures

```ts
interface FallingWord { id, text, x, y, speed, spawnTime }
interface StageData    { title, description, words, spawnInterval, speedRange }
```

`GAME_SETTINGS` (top of App.tsx) holds all tunable constants: `initialLives`, `maxWords`, `bumpScore`, `comboBonus`, `speedBonusMax`, `speedBonusTime`, `bunnyMaxWeight`, `bunnyMinWeight`, `missWeightStep`, `hitWeightStep`, `wordsPerStage`, `fallBottomY`.

`STAGES` is a **7-element** array. The active stage index is tracked in `stageIndex` state and advances when `wordsCleared >= GAME_SETTINGS.wordsPerStage` (30 words). `currentStage` is a plain array lookup: `STAGES[clamp(stageIndex, 0, STAGES.length - 1)]`.

### Game loop

Two parallel timers run while `running && !gameOver && !paused && !stageClear`:

1. **`requestAnimationFrame` loop** (`useEffect` on `[running, gameOver, paused, stageClear]`) — moves each `FallingWord` by `speed * delta * 1.2` per frame, calls `handleMiss` for any word whose `y >= fallBottomY` (82 = 82% from top), then filters them out. Uses `missedIdsRef` to prevent double-processing.
2. **`setInterval` spawner** (`useEffect` on `[running, currentStage, gameOver, paused, stageClear]`) — adds a new random word every `currentStage.spawnInterval` ms, up to `GAME_SETTINGS.maxWords`. Spawn speed accelerates within a stage: `baseSpeed * (1 + (wordsClearedRef.current / wordsPerStage) * 0.6)`.

### Scoring

`points = bumpScore + speedBonus + combo * comboBonus`. `speedBonus` is based on response time from `FallingWord.spawnTime`: `max(0, round(speedBonusMax * (1 - responseTime / speedBonusTime)))`.

### Korean IME input handling

`onCompositionStart` sets `compositionActive = true`; `onCompositionEnd` clears it and syncs the final composed value. The `onChange` handler only attempts auto-match when `compositionActive` is false, preventing mid-syllable false matches. Enter key calls `commitInput`, which also guards against an active composition.

### Bunny mechanics

`bunnyWeight` (float, clamped to `[bunnyMinWeight, bunnyMaxWeight]`) rises on each hit and falls on each miss. It maps linearly to one of 10 PNG images (`1.png` = thinnest, `10.png` = fattest). `bunnyMood` drives the CSS class (`bunny--happy`, `bunny--sad`, `bunny--run`, `bunny--normal`) and the run animation triggers on game over.
