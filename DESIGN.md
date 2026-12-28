# Design

**Idea:** a broken thing, mended with gold. Roger's book *Healing Our Broken Places* has a kintsugi bowl on its cover, and its message is "You are saved. And you don't have to stay broken." The whole site is porcelain with a gold seam.

**Signature:** the bowl on the home page breaks apart, comes back together and is mended with gold as you scroll.

**Motion:** things settle together, then gold pours into the join. Nothing bounces, and nothing just fades up.

**First screen:** Roger's name, his portrait and the crack that runs through both.

## Rules

- A crack never crosses a face.
- Gold means "mended": seams, the mark under links and the reading line beside a post. It is never a background or a plain accent line.
- Every post draws its own crack from its address, so no two are the same and none change.
- The seam in a post's margin fills as you read. That is the progress bar.
- With reduced motion on, everything is shown already mended and still.
- No em or en dashes, no small tracked labels above headings.

## System

| Role | Value |
|---|---|
| Porcelain, glaze | `#eceeec`, `#f8f9f7` |
| Ink, muted | `#1b1d1f`, `#555b5e` |
| Slate, deep slate | `#23282b`, `#181c1e` |
| Gold, light gold, gold for text | `#c2963c`, `#e6c877`, `#75550f` |

- Headings: Bodoni Moda, because the RL logo is a high-contrast Bodoni-style serif.
- Everything else: Atkinson Hyperlegible Next, made for readers with low vision. Posts are 20px with a "Larger text" button.
- Corners are 3px. Porcelain chips, it does not round off.

## How it works

- `src/lib/seam.ts` makes every crack and bead of gold from a seed word.
- `src/scripts/bowl.js` is the only heavy script. It loads when the bowl is near, and a picture stands in for it without WebGL or with reduced motion.
- No GSAP and no smooth-scroll library: scrolling stays native, and page changes use the browser's own view transitions.
