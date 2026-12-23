# create-prezzer

<p align="center">
  <a href="https://hyperb1iss.github.io/prezzer/">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/hyperb1iss/prezzer/main/docs/brand/banner-still.svg">
      <img src="https://raw.githubusercontent.com/hyperb1iss/prezzer/main/docs/brand/banner.svg" alt="prezzer: cinematic presentations as code" width="100%">
    </picture>
  </a>
</p>

[![npm](https://img.shields.io/npm/v/create-prezzer?logo=npm&logoColor=white&color=ff6ac1)](https://www.npmjs.com/package/create-prezzer)
[![License](https://img.shields.io/github/license/hyperb1iss/prezzer?color=80ffea)](https://github.com/hyperb1iss/prezzer/blob/main/LICENSE)

Create a complete [Prezzer](https://github.com/hyperb1iss/prezzer) deck:

```bash
bun create prezzer my-talk
bun create prezzer my-talk --theme noir
```

The command writes the starter, installs dependencies with Bun, and initializes Git when the target is not already inside a repository.

```text
--theme <name>  start from a theme: silk-circuit, silk-dawn, blueprint, signal,
                phosphor, conservatory, riso, noir
--force         write into a non-empty target; template files overwrite name collisions
--no-install    skip bun install
--no-git        skip git init
-h, --help      show usage
```

The generated deck supports `bun dev`, `bun run check`, and `bun run build`. Its build output is one offline file at `dist/index.html`.

[See every theme](https://hyperb1iss.github.io/prezzer/gallery/) before you pick one, or change it later in `src/theme.ts`. The [Prezzer repository](https://github.com/hyperb1iss/prezzer) has the authoring guide and the full reference.
