# Mediterra Mussel Farm website

Static site: plain HTML, CSS and JavaScript. No build step, no framework. Hosted on Vercel.

Colours follow the design hand-off: sea-mist `#EEF1F3`, navy `#062443`, blue `#1F6FEB`, deep-sea panels `#04162a` → `#062443` → `#0f4a63` with cyan `#7cc5e3`, and orange `#e8862f` for small dots and the enquiry button. They are set as tokens at the top of `styles.css`.

```
index.html        English homepage   → https://mediterramf.com/
el/index.html     Greek homepage     → https://mediterramf.com/el
insights.html     Market notes (English only)
styles.css        All styling, shared by every page
script.js         All interactions, shared by every page (English and Greek strings at the top)
images/           Farm photos, the long-line diagram, and the Wikimedia photos
admin.html        Image manager (not linked from the site)
```

To look at it locally, run `python3 -m http.server` in this folder and open http://localhost:8000.

## The page, top to bottom

| Section (id) | What it does |
|---|---|
| `#top` | The logo opens like a shell as you scroll, revealing the hero. Only on the first visit per browser session; skipped with reduced motion. |
| `#story` | Paragraph lights up word by word; facts with count-up numbers. |
| `#essay` | "A day on the water": eight photos, pinned while you scroll. Plain photo list on phones. |
| `#origin` | History of the strait: the strait today, both bronzes and the springs, all visible at once. |
| `#cultivation` | Long-line diagram with clickable points. |
| `#mussels` | Species and harvest calendar. The calendar marks the current month in Greece. |
| `#responsibility` | Respect, Care, Family. |
| `#contact` | Partnership form with a live summary, plus email and phone. |
| `#careers` | Job application form. |

## Editing text

English and Greek are two separate files with the same structure. When you change a section in `index.html`, make the same change in `el/index.html`. Text the scripts write (form errors, the email that opens, calendar messages) is in the `T` object near the top of `script.js`, in both languages.

House style: no em dashes in visible text.

## Images and the admin panel

The admin panel's Images tab changes pictures without editing code. Slots and where they appear:

| Admin slot | Where on the page |
|---|---|
| Hero | Background behind the hero headline |
| Method | The photo beside the careers form |
| Gallery 1 to 6 | The first six photos of "A day on the water". The caption typed in the admin replaces the photo's title. Photos 7 and 8 come from `images/`. |
| Logo | Navigation logo |

## Forms, submissions and the admin panel

The partnership and careers forms send to a Vercel function (`api/submit.js`). It saves each submission to Supabase, stores CVs in a private bucket, and emails a branded notification to mediterramf@gmail.com through Resend, using the `RESEND_API_KEY` environment variable in Vercel. Visitors see a thank-you message on the page. If sending fails, the form stays filled in and shows a message with an email link.

`/admin` (`admin.html`, `admin.js`) uses a real Supabase login. Only emails listed in the `admins` table can see or change anything; the database enforces it. Tabs: Enquiries, Applications (with CV downloads), Images.

**Setup steps are in `supabase/SETUP.md`.**

## SEO

Each page has a title, description, canonical URL, English/Greek `hreflang` links, Open Graph and Twitter preview tags, and Organization structured data (JSON-LD). `robots.txt` and `sitemap.xml` are in the root; `/admin` is excluded from search. After launch, add the site in Google Search Console and submit `https://mediterramf.com/sitemap.xml`.

## Still to confirm before launch

- Contact email and phone (currently mediterramf@gmail.com and +30 698 409 2007).
- VAT and GEMI registry numbers for the footer (left out until confirmed).
- Dates for the Artemision bronzes, with the National Archaeological Museum.
- Traceability and food-safety wording before making specific claims.
- A privacy policy page (it must cover CV storage and how long CVs are kept), and a cookie notice if analytics are added. Then link both from the footer and from the consent boxes.

## Credits

Artemision bronzes and Loutra Aidipsou photos come from Wikimedia Commons; their credits and licences are shown next to each photo on the page. Keep them. All other photos and the logo belong to Mediterra Mussel Farm.
