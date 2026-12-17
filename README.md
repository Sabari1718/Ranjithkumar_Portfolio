# Ranjith Kumar, portfolio

Next.js, PostgreSQL (Prisma) and an admin studio at `/admin` that edits everything on the site.

## Start

```bash
npm install
cp .env.example .env   # fill in the values
npm run cms:setup      # creates the tables, imports the original content, creates the administrator
npm run dev            # http://localhost:3000, the admin is at /admin
```

For production: `npm run build`, then `npm run start`.

`npm run cms:setup` can be run again at any time. It only adds what is missing and never
changes anything that was edited in the admin.

## How content works

- Every record has a draft and a published version. Visitors see the published one only.
- Publishing updates the public pages at once. No build is needed.
- Deleted records go to the trash and can be restored.
- Uploads are stored in PostgreSQL, or in Cloudinary when its three variables are set.

## Where things are

| Path | What |
| --- | --- |
| `src/lib/cms-schema.ts` | Every editable section, its fields and its checks |
| `src/app/admin/content-actions.ts` | Saving, publishing, ordering, deleting |
| `src/app/admin/media/upload/route.ts` | Uploads |
| `src/lib/published.ts` | What the public pages read |
| `src/components/admin` | The admin interface |
| `scripts/seed-content.ts` | Imports the original content |

## Hosting

The host needs PostgreSQL and the variables in `.env.example`. Some hosts limit the size of a
request (Vercel: about 4.5 MB), which also limits uploads there. A Node.js server has no such limit.
