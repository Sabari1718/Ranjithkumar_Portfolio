# Artwork and content

The site shows only Ranjith's original designs, extracted from the portfolio PDF. Nothing is
redrawn or generated, and no slot ever shows placeholder artwork. A project with no artwork is
hidden.

## Extracting the artwork from the PDF

1. Put the PDF at `reference/Portfolio.pdf`. It is git-ignored because of its size.
2. Run `npm run assets:extract`. The first run takes a few minutes.
   - **Inventory.** This goes to `reference/extracted/`, which is git-ignored.
     - Every page is rendered.
     - Every embedded image is saved at its native resolution with transparency.
     - The text of each page is saved.
     - `index.html` shows each image with its id (for example `p11-i12`) and where it sits on the page, in PDF points.
   - **Mapping.** `reference/asset-map.json` says which artwork becomes which website file. Two kinds of entry are supported:
     - an embedded image: `"image": "p14-i06"`
     - a region of a page in PDF points: `"page": 5, "rect": [x0, y0, x1, y1]`

     A region is rendered straight from the PDF's vector drawing, which is how the 12 logos and the AquaPure lockups are produced. Options:

     | Option | What it does |
     | --- | --- |
     | `dpi` | Render resolution for a region |
     | `background` | `"transparent"` or a hex colour |
     | `skipImages` | Leave out drop shadows, given by their pixel size |
     | `knockout` | Leave out the card behind a logo |
     | `trim` | Trim empty margins |
     | `maxSize` | Longest side in pixels |
     | `quality` | WebP quality |
   - **Output.** Optimised WebP files are written to `public/images/…`.
   - **Manifest.** `src/data/images.generated.json` records each file's size and a tiny blur placeholder.
3. After you edit the map, re-run only the mapping step:
   - all entries: `npm run assets:extract -- --map-only`
   - only some entries: `npm run assets:extract -- --map-only --only=logos/`

`npm run dev` and `npm run build` refresh the manifest automatically (`npm run assets:sync`).

## Where the content lives

| What | File |
| --- | --- |
| Name, role, intro, navigation | `src/data/site.ts` |
| Projects and the categories they belong to | `src/data/projects.ts` |
| Logo folio (12 logos) | `src/data/logos.ts` |
| AquaPure case study copy | `src/data/aquapure.ts` |
| Social media posters | `src/data/posters.ts` |
| Packaging | `src/data/packaging.ts` |
| Contact links | `src/data/contact.ts` |

## Still to provide

Nothing here is invented. Each item stays hidden until the real details are added.

- **Contact links:**
  - Fill in `src/data/contact.ts`, or set these variables:
    - `NEXT_PUBLIC_CONTACT_EMAIL`
    - `NEXT_PUBLIC_CONTACT_INSTAGRAM`
    - `NEXT_PUBLIC_CONTACT_BEHANCE`
    - `NEXT_PUBLIC_CONTACT_LINKEDIN`
  - Each link appears once it has a value.
- **Print Media Design and UI/UX Design:** these are listed in the portfolio's contents, but the PDF has no artwork for them. To publish them:
  1. Add their images to the asset map.
  2. Give the categories a cover and a count in `src/data/projects.ts`.
  3. Add a page under `src/app/work/`.
- **Site URL**, used for SEO and the sitemap: set `NEXT_PUBLIC_SITE_URL`.
