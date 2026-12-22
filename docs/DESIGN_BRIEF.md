# DESIGN BRIEF — Phase 4 Visual Upgrade (apps/web)

Target: modern curated concept store. Warm editorial feel, layered section rhythm, zero broken images.
Stack constraints: React 19 + Tailwind v4 (@theme tokens in src/index.css), hash routing (#/...), i18n via src/i18n (en.json + mk.json, same keys). Do not change src/services/api.ts, AuthProvider, CartProvider.

## 1. Visual Direction

Typography pairing
- Display/headings: `Georgia, "Times New Roman", serif` (editorial serif, no network dependency) OR optional Google Fonts "Fraunces"/"Playfair Display" — default to the offline stack to keep the build self-contained.
- Body/UI: keep existing `--font-sans` (Inter/Segoe UI stack).
- Scale: hero h1 text-4xl→text-6xl tracking-tight; section titles text-2xl→text-3xl; eyebrow labels uppercase text-xs tracking-[0.2em] text-accent.

Color palette (extend @theme in index.css)
- --color-canvas: #FAF9F7 (crisp light background)
- --color-stone-band: #F1EDE6 (warm sand section band)
- --color-charcoal: #1C1917 (dark feature banner background)
- --color-ink: #111111 (body text, existing --color-brand)
- --color-accent: #C2410C (terracotta/rust CTA, existing)
- --color-accent-soft: #E8D9CC (soft clay for hover chips/dividers)
- Muted text: stone-500; borders: stone-200.

Layered section rhythm (alternate, never flat single-color)
1. Hero — full-bleed photography + dark gradient scrim.
2. Featured drop strip — canvas light.
3. Category tiles — stone-band warm.
4. Editorial/lookbook feature — charcoal dark banner with light text.
5. Newsletter — stone-band or accent-soft tint.
6. Footer — charcoal or canvas with top border.

Textures & gradients
- Hero scrim: `bg-gradient-to-t from-black/70 via-black/35 to-black/10`.
- Subtle paper texture on stone bands via low-opacity radial-gradient utility class `.band-texture` (CSS only, no image).
- Cards: rounded-2xl, shadow-sm hover:shadow-md transition; image containers with `aspect-[3/4]` + `object-cover` + neutral bg (`bg-stone-100`) so nothing shifts or breaks.
- Spacing scale: sections `py-16 sm:py-20`, container `max-w-7xl px-4 sm:px-6`, grid gap 6/8.

## 2. Image Sourcing Plan

Default = local placeholder assets committed under `apps/web/public/images/` (guaranteed offline, zero broken boxes). Each placeholder may be a simple solid-color/gradient SVG or a downloaded Unsplash photo. Launch-time replacements: verify each Unsplash URL below renders before swapping; record any that fail.

Exact remote URLs to use (append `?w=<width>&q=80&auto=format&fit=crop`):
- Hero (21:9, w=2400): images.unsplash.com/photo-1441986300917-64674bd600d8 (retail interior)
- Campaign/lookbook banners (16:9, w=1600): photo-1483985988355-763728e1935b (fashion street), photo-1445205170230-053b83016050 (clothing rack)
- Category tiles (4:5, w=800): photo-1490481651871-ab68de25d43d (fashion), photo-1526170375885-4d8ecf77b99f (accessories/home), photo-1512820790803-83ca734da794 (books/paper)
- Product cards (3:4, w=600): reuse product API image URLs; fallback tile = bg-stone-100 + centered lucide `ImageIcon`.
- About studio/editorial (16:9 w=1400 + square w=800): photo-1497366216548-37526070297c (office/studio), photo-1524758631624-e2822e304c36 (workspace)
- Contact/showroom ambiance (21:9 w=2000): photo-1555529669-e69e7aa0ba9a (storefront)
All Unsplash images are royalty-free under the Unsplash License. If a URL 404s at build/preview time, keep the local placeholder and note it in the launch checklist.

## 3. Layout Wireframes

Homepage (top → bottom)
- HERO: full-bleed image, scrim, eyebrow label, serif h1, sub-headline, primary CTA (#/category/women style) + ghost CTA.
- FEATURED DROP STRIP: horizontal scroll/grid of 4 product cards on canvas.
- CATEGORY TILES: 3–4 tiles, aspect-[4/5], hover:scale image zoom + overlay label; stone band.
- EDITORIAL FEATURE: charcoal banner, split text/image, CTA to /about.
- NEWSLETTER: centered form (email input + button), confirmation state, stone band.
- FOOTER: 4 columns (brand+blurb, Shop links, Company: About/Contact, Legal: Terms/Privacy/Shipping), copyright.

/about: hero banner (image + title), brand story 2-col text, curation philosophy card, editorial image grid (3 squares), values strip (3 icon cards), timeline strip (4 milestones).
/contact: showroom image header, 2-col: contact details + opening hours table | styled form (name, email, message, client-side validation, success confirmation state), map placeholder card below.
/terms: sticky table-of-contents sidebar (anchors) + sections: Orders, Shipping, Returns, Payments, Intellectual Property; readable max-w-prose.
/privacy: sections: Data We Collect, Cookies, Order Processing, Your Rights, Contact; same TOC pattern, max-w-prose.
/shipping: delivery zones table, timeframes list, return policy highlights (3 cards), FAQ accordion (details/summary or state-driven).

Routing: extend src/router.ts parseHash with views 'about' | 'contact' | 'terms' | 'privacy' | 'shipping' (hashes #/about etc.), wire switch in App.tsx, add links in Header nav + Footer.