# Don't buy this. Buy that. Part 3 (iPad Edition)

TikTok photo slideshow, 6 slides, 1080x1920. Upload `final/01.png` to `final/06.png` in order.

- Text, prices, specs, sources and image positions: `data/same-price-03.json`
- Re-render everything: `npm install`, then `npm run render`. It also checks every value on the slides against the JSON and that the TikTok safe zones are free.
- Product images: `images/`, sources in `images/sources.txt`. The untouched downloads (`images/originals/`) are not in the repo; they are only needed for `cutout.mjs`.
- `comparison.png`: part 2 (left) next to part 3 (right).
