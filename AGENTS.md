# ZipPix

Image compressor that runs entirely in the browser. Hard guarantee: image data stays on the device, so every feature works client-side.

Bun is the package manager and test runner. Before calling work done, run `bun run lint`, `format`, `type-check`, `test` and `test:e2e`; CI gates deploys on all of them.

## Layered architecture

Each layer imports only from the layers below it. ESLint enforces this (`LAYERS` in `eslint.config.js`).

```
src/
├── pages/                    Routes. Connect stores and hooks to components.
├── components/               Feature components. May read stores and hooks.
│   ├── ui/                   Reusable controls. Props in, callbacks out.
│   └── illustrations/        Reusable SVG artwork. Props only.
├── hooks/                    React behaviour: worker orchestration, paste, debounce.
├── store/                    Zustand state and actions. One store per mode.
├── workers/                  Off-thread compression. protocol.ts is the contract.
├── lib/                      Framework-free logic: pipeline, formats, security.
└── types/                    Shared types and defaults.
```

Place code by asking what it needs:

| It needs…                       | Layer                    |
| ------------------------------- | ------------------------ |
| neither React nor app state     | `lib/`, with a unit test |
| state shared between components | `store/`                 |
| React lifecycle, but no markup  | `hooks/`                 |
| markup, and one feature uses it | `components/`            |
| markup, and any feature could   | `components/ui/`         |

Import across folders with `@/`.

## Reusable components

Compose from what exists before writing markup: look through `components/ui/` first, then `components/`. A new control or repeated class string starts in `ui/` the second time it is needed.

- **`ui/` components are controlled**: the value and `onChange` come from the parent.
- **Style through tokens** from `src/index.css` (`bg-card`, `text-muted-foreground`, `bg-primary`). A new colour becomes a token with a light and a dark value. Artwork may use literal colours for things that look the same day and night.
- **Settings panels** are built from `Group`, `GroupRow`, `SliderRow`, `SegmentedControl` and `ToggleChip`.
- **Single and batch mode share** `Landing`, `Dropzone` and `ControlPanel`; a change there reaches both.
- **Isometric art** is built from `IsoBox`, `IsoGround` and `IsoExtrude`. A new feature icon is one path on a 24×24 grid added to `GLYPHS` in `IsoIcon.tsx`.

## Motion

Animate `transform` and `opacity` only, in SVG too: one looping `stroke-*` property kept the whole beach repainting. Wrap anything that loops in the `ambient` class so the footer's pause button controls it. Reduced motion is handled globally in `index.css`. `WaterFill` always shows a real quantity.

## Adding a compression setting

A setting touches every layer; missing one fails silently:

1. `types/`: optional field on `CompressionSettings`, where unset means off.
2. `lib/persistedSettings.ts`: validate it in `sanitizeSettings`. Stored values are untrusted.
3. `store/imageStore.ts` and `store/batchStore.ts`: add the key to the persisted list.
4. `workers/compression.worker.ts`: apply it. If it changes pixels, add it to `pixelsUnchanged`, or the user may get their untouched original back.
5. `components/ControlPanel.tsx`: expose it.

## Gotchas

- On Windows, run Playwright from `D:\…` with a capital drive letter. From `d:\…`, where VS Code opens terminals, it can load itself twice and report "No tests found".
- Inside `ImageEditor`, change the edit through `patch` so the step can be undone.
- The area around the photo in the editor stays neutral grey (`--photo-surround`); a tint there skews how colours look.
- The CSP exists twice, in `index.html` and `serve.ts`. Change both.
- Files are checked by magic bytes through `lib/intake.ts`; route every new way of opening an image through it, and show the message it returns.
- `lib/sourceReuse.ts` lists the file parts known to be harmless. Keep it an allowlist: it backs the promise that metadata is stripped.
- The IMG.LY CDN may only be contacted after the user switches on background removal. The privacy policy says so.
- `zod` stays on 3 because `@imgly/background-removal` breaks on 4. CI ignores that one advisory.
- The Bun version lives in `Dockerfile` and in `packageManager` in `package.json`. Change both. A test fails when they differ, which is expected on Dependabot's image updates.
