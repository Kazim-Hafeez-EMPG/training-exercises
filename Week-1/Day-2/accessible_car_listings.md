# Accessible car listings page

**Task:** a static car listings page with a semantic header and main, a labelled filter form, and a card grid that collapses to one column on a phone. Score 90+ on Lighthouse accessibility. Then use the filter form and reach every card with the keyboard only, and listen to one card with VoiceOver or NVDA.

Code: [`car-listings/`](car-listings) (`index.html`, `styles.css`, `filter.js`). No build step, no dependencies.

## Run it

```bash
cd Week-1/Day-2/car-listings && python3 -m http.server 8765
```

Open http://localhost:8765/.

## What makes it accessible

| Requirement | How it's done |
|---|---|
| Semantic layout | `<header>` with a labelled `<nav aria-label="Main">`, one `<main>`, `<footer>`. Headings go h1 (page) → h2 (Filter cars, Results) → h3 (each car). |
| Skip link | First Tab stop is "Skip to results". It jumps to the Results heading (`tabindex="-1"` so it can take focus). |
| Labelled form | The form's section is named by its heading (`aria-labelledby`). Every input has a `<label for>`. Fuel checkboxes are grouped in a `<fieldset>` with a `<legend>`. Hints are tied to their input with `aria-describedby`, so a screen reader reads them with the field. |
| Filter results announced | The "Showing 4 of 12 cars" line is `role="status"`, so a screen reader reads the new count after you press "Show cars" without moving focus. |
| Hidden cards are really gone | Filtered-out cards get the `hidden` attribute, which removes them from Tab order and from the accessibility tree. |
| Cards | Each car is an `<li>` holding an `<article>` named by its title. The title is the only link in a card: one Tab stop per card. The link's `::after` covers the whole card, so a mouse can click anywhere on it. Specs use a `<dl>` so "Mileage: 38,000 km" is read as a pair. The price has a visually hidden "Price:" prefix. Car pictures are decorative CSS and hidden from screen readers. |
| Focus | One clear 3px magenta focus ring for everything. On a card, the ring goes around the whole card (`:has(a:focus-visible)`). |
| Phone layout | Mobile-first CSS grid: 1 column under 40rem, 2 columns from 40rem, 3 from 64rem. Same for the form fields. Tap targets are at least 44px tall. Zoom isn't blocked. |
| Contrast | Body text 15.6:1 or better, muted text 7.0:1, links and buttons 7.1:1, header 10.5:1, input borders 4.8:1, focus ring 6.7:1. AA needs 4.5:1 for text and 3:1 for borders. |
| Works without JS | The form is a plain GET form. JS filters in place and keeps the filters in the URL (`?make=honda&fuel=petrol`), so a filtered view can be shared or reloaded. |

## Lighthouse

Lighthouse 12.2.1, headless Chrome, 27 Nov 2026, against `http://localhost:8765/`:

| | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Mobile | 100 | **100** | 100 | 100 |
| Desktop | 100 | **100** | 100 | 100 |

The first run had Best practices at 96 because of a 404 for `/favicon.ico`. An inline SVG favicon fixed it.

To re-run it yourself: Chrome DevTools → Lighthouse → Accessibility → Analyze page load. Or:

```bash
npx lighthouse@12.2.1 http://localhost:8765/ --only-categories=accessibility --view
```

<!-- Add your own screenshot: ![Lighthouse accessibility score](screenshots/lighthouse.png) -->

## Keyboard only

Checked in the browser with the keyboard only, at phone width (375px):

1. **Tab** → "Skip to results" appears top left.
2. **Tab** ×5 → past AutoBazaar, Buy, Sell, Help → into **Search**. Typed `Lahore`.
3. **Tab** through Make, Body type, Max price → **Petrol** checkbox, **Space** to check it.
4. **Enter** submits the form → "Showing 1 of 12 cars" (2021 Toyota Corolla Altis 1.6). URL became `?q=Lahore&fuel=petrol`.
5. **Tab** to **Clear filters**, **Enter** → "Showing all 12 cars".
6. **Tab** ×12 → every card, in order, from Corolla Altis to Honda HR-V. Each card gets a ring around the whole card. One more Tab leaves the page.
7. **Shift+Tab** goes back through them in reverse.

Other keys that work: arrow keys inside the selects, **Space** toggles checkboxes, **Enter** on a card's title follows its link.

Result: every control and all 12 cards can be reached without a mouse, and focus is always visible.

## Screen reader: one card

This one needs to be done by ear, so it's yours to run. Turn on VoiceOver with **Cmd+F5** (or NVDA on Windows), use Safari for VoiceOver, and open the page.

**Steps (VoiceOver):**

1. **VO+U** (VO = Ctrl+Option) → Landmarks rotor should show *banner*, *Main navigation*, *main*, *Filter cars*, *Results*, *contentinfo*. Arrow left/right for Headings: h1, two h2s, twelve h3s.
2. Pick **2021 Toyota Corolla Altis 1.6** from the Headings list.
3. Read the card with **VO+Right Arrow** one item at a time.

**What you should hear, roughly** (wording varies by version):

> heading level 3, link, 2021 Toyota Corolla Altis 1.6
> Price: PKR 6,450,000
> description list, 4 items
> Mileage, 38,000 km
> Fuel, Petrol
> Gearbox, Automatic
> City, Lahore
> end of description list

You should not hear anything for the car picture.

4. Back in the form, tick **Hybrid** and press **Show cars**. VoiceOver should say "Showing 2 of 12 cars" without you moving.

**What I heard:** _fill in after the test_

<!-- ![VoiceOver caption panel reading the card](screenshots/voiceover-card.png) -->
