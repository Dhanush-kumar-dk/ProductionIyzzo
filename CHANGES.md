# Yearnit: UI and codebase update

Copy `src/`, `tailwind.brand.cjs` and `.env.example` over your project, then do the three setup steps below.

## Setup (required)

1. **Add the design-token preset** to `tailwind.config.js`:
   ```js
   presets: [require("./tailwind.brand.cjs")],
   ```
   If your config is ESM, use `import brand from "./tailwind.brand.cjs"` and `presets: [brand]`.
   The preset adds the `brand-*`, `ink-*`, `amazon` and `surface` colours and the animations the new components use. It also keeps the `xs:` breakpoint, `shadow-2xs`/`shadow-xs`, `font-poppins`, `animate-scale-in` and `animate-slide-up` utilities that existing pages already use.
2. **Delete `src/components/Carousel.tsx`**. `ProductGrid.tsx` replaces it.
3. **Remove Bootstrap**: `npm uninstall bootstrap`. App.tsx no longer imports it.
   Then check the text-heavy pages (About, Privacy, Terms, Disclosure). Bootstrap's reset gave paragraphs a bottom margin, and some of those pages may need `space-y-*` added.

## Security (do this today)

- **Rotate the Amazon Creators API client secret.** It was hard-coded in `src/config/api.ts` as a `VITE_` fallback. That file is in your repo and in this shared project, so treat the secret as exposed. It has been removed from the client code. Keep it only on the server, as `AMAZON_CLIENT_SECRET` without the `VITE_` prefix.
- Your Supabase publishable key and Firebase config are meant to be public. Admin writes are still only as safe as your **Supabase RLS policies** and your backend checks, because the admin pages run their guard in the browser.

## Revenue bug fixed

`config/api.ts` set the default tag to `dk29112306-21.izzyo_app`, which is not a valid Associates tag. Login and Google sign-in wrote that value to `localStorage.trackingId`, and every Amazon link built after sign-in then used it. So signed-in users probably earned no commission.

Now there is one tag (`dk29112306-21`), and a stored tag is only used if it has a valid format. Invalid stored values are cleared automatically.

## Broken feature fixed: wishlist

The saved-deals drawer said "tap the heart on any deal card", but no card had a heart, so nothing could ever be saved. Now:
- Every product card has a heart button, and the product page has a Save button in the verdict box and in the sticky buy bar.
- `useSavedDeals()` (built on `useSyncExternalStore`) keeps the header count, cards and drawer in sync, including across browser tabs.
- Existing saved items are kept, because the storage key is unchanged.

## Architecture

| Before | After |
|---|---|
| Each page copy-pasted `openLogIn` state, a `<LogIn>` overlay, `<TopBar>` and `<Footer>` | `UIProvider` (context) owns the sign-in dialog and the saved-deals drawer, and `SiteLayout` gives every page its header and footer |
| Categories were defined three times with different ids and labels, plus a 150-line string-matching filter | One list in `data/categories.ts`, with `productInCategory()` |
| Each modal handled Escape, scroll lock and focus in its own way, or not at all | One `ui/Modal` with portal, Escape, click-outside, scroll lock, focus in and focus restore |
| `Carousel.tsx` (which wasn't a carousel) | `ProductGrid.tsx` with sorting by score, price and discount |
| Star rating SVG duplicated in two files | `ui/Stars.tsx` |
| Bootstrap CSS + JS loaded next to Tailwind (about 80 KB gzipped), with `!important` hacks in the footer | Removed |
| The home-page category filter lived only in memory | Stored in the URL (`/?category=audio`), so filtered views can be shared and track in analytics |
| Changing the query string scrolled the page back to the top | Scroll-to-top now runs only when the path changes |
| `TopBar` and `AdminButton` each ran a Firebase auth listener plus an admin check | One check, in `TopBar` |

Pages you haven't migrated yet keep working: `TopBar` still accepts `openLogIn`. To migrate a page, remove its own modal, TopBar and Footer and wrap its content in `<SiteLayout>`.

## UI

- **Brand alignment**: the site used an orange "Y" tile, amber, orange, blue and purple. None of these matched the real logo (a violet bag, an orbit ring and a gold spark on navy). The new inline `BrandMark` SVG (about 1 KB) and the colour tokens are taken from `yearnit_logo.png`. Amazon yellow is used only on "Check price on Amazon".
- **Hero**: shows the highest-scored product as an "Editor's top pick" card with a direct path to its review. Stats are now computed from the catalogue, and the hard-coded "Updated December 2026" is gone.
- **Product card**: the Yearnit score is shown on the image (it's your differentiator and wasn't shown on cards before). It also has the verdict line, a heart button, a discount badge, and a quieter affiliate note under the call to action. The whole card is now a real link (stretched-link pattern), so keyboard use, Cmd/Ctrl-click and screen readers all work.
- **Product page**: Save and Price-alert buttons sit side by side, and a skeleton loader replaces the spinner. Colours are on-brand, and the nested `<main>` is fixed.
- **Header**: a real Search button, the active page is highlighted in the nav, a "Skip to content" link has been added, and the mobile drawer has slide-in animation and focus handling.
- **Sign-in**: Google comes first (less effort, so more sign-ups), plus a "Forgot password?" link, a show/hide toggle for the password, and friendlier error messages.
- **404**: on-brand, `noindex`, and links to the buyer guides.
- **Accessibility**: a site-wide `:focus-visible` ring, and animations respect `prefers-reduced-motion`.

## Checked

- TypeScript strict mode (`noUnusedLocals` included) passes on all changed files.
- Built and run in a headless browser with sample data, at desktop (1440px) and mobile (390px). Checked: home page, category filter in the URL, saving two items with the heart, the saved-deals drawer, the product page, sign-in and 404.

## Recommended next steps

1. Migrate the remaining pages (About, Authors, Disclosure, Contact, How we test, Privacy, Terms, Profile, Search) to `SiteLayout`.
2. Move the admin guard into a single `<RequireAdmin>` route wrapper instead of repeating the check on each admin page.
3. Split vendor code (`firebase`, `framer-motion`) into separate chunks. The main bundle is about 150 KB gzipped.
