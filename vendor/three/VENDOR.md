# Vendored Three.js

| | |
|---|---|
| Package | [`three`](https://www.npmjs.com/package/three) (official npm package) |
| Version | `0.187.0` (published 2026-10-30) |
| Tarball integrity (npm `dist.integrity`, re-checked locally) | `sha512-Qiu7R+Cmh8CstZsY1uJOSWnVlfo7ZtNLV7mF8Jltk3LB3AtDu9cRZlcnRKkAk8Y4z6KKw35z7Y7Urd7jWY8etA==` |
| Licence | MIT — see `LICENSE` (copied unchanged from the package) |
| Files | `build/three.module.js` and `build/three.core.js` without their comments and indentation, `LICENSE` unchanged |

The two scripts are the official ones, only shorter: 215 KB to download instead of 368 KB. `scripts/strip-comments.mjs` made them. It
compares every token and the whole syntax tree with the official file before it writes anything; the license at the top stays.

```
node --expose-internals scripts/strip-comments.mjs package/build/three.module.js vendor/three/three.module.js
node --expose-internals scripts/strip-comments.mjs package/build/three.core.js vendor/three/three.core.js
```

SHA-256 of the official files, before:

```
104f56145899722094556490d787aae0617cc2fc3382f31df02d724ea1aee341  three.module.js
613e370f76638fdef83926642bf256dc9615684922de1ce1f63a8583e5d78578  three.core.js
```

SHA-256 of the files here:

```
6e95e11db8f8b47ec2aedbc7cc44fde861a06978142d36bdf0330efcfe74f6a5  three.module.js
0a1c9e5d2305a72f85e7d48fa4dfb5541d216803c333d3e77af4617b3ef4a8c3  three.core.js
8b378ebe60e2fe500158cb0ac71cb5e8b7d92953c2abcc63a0eb90499653b5bc  LICENSE
```

No addons, loaders or other packages are used. The page loads these files from
the same origin; no CDN is involved. `tests/animation.test.mjs` pins the hashes.
