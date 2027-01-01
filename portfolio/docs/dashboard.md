# Dashboard

`/admin`, one account (`php artisan portfolio:admin` creates it, or changes its email and password). There
is no sign-up and no password reset by web.

## Finding your way
The left menu groups the screens; it folds on wide screens and becomes a drawer on a phone. **Ctrl K** jumps to
a screen or to any record by name. The overview shows measured visits (when measurement is on) and, apart
from them, the state of your content: published and draft counts, what is waiting, what is missing.

## Publishing
New entries are drafts. **Save draft** never changes the public site; **Publish** does. "Unpublished edits"
means the public copy is older than your draft: publish it, or **Discard edits**. **Preview** (English or
French) shows the real public page with your draft in it. **Unpublish** and **Archive** remove it from the
site and keep it here.

Lists have a search box, a filter by state, and checkboxes to publish, unpublish, archive or delete several
entries at once. Drag entries to reorder them (also from the keyboard); reordering is off while the list is
filtered. Deleting cannot be undone.

## Where each part of the site is edited
| On the site | Screen |
|---|---|
| Name, portrait, introduction, email and location and whether they show | Profile |
| The three large panels of the home page | Pillars |
| Headings, buttons and their links, order of the home sections, About gallery | Page texts |
| Page headings, introductions, search engine texts, visibility of each page, French on or off, copyright | Settings |
| Menu, sub-menus and footer links | Navigation |
| GitHub, LinkedIn and other profiles | Social links |
| "Beyond the CV" chapters | Beyond the CV |
| Downloadable CV | CV and documents |
| Projects, research, outputs, places, people | Work |
| Experience, education, certifications, achievements, community | Path |
| Tool names and logos | Skills and tools |
| Extra pages made of blocks | Custom pages, then add them under Navigation |

Profile, Settings, Page texts and the unpublishable lists (skills, people, pillars, links, navigation) apply
as soon as saved.

## A few rules worth knowing
- **Certifications**: tick *I have completed this and obtained it*, or publishing is refused.
- **Experience and education** are separate. Tick *In progress* for a degree not yet obtained.
- **Research**: *Participation* (training, seminars) is separate from *My contribution*. Link a place or a
  person only when you can state it.
- **Project**: a short description is needed to publish.
- **CV**: upload the PDF, create a document, tick *Offer it for download*, publish. Remove your phone number
  and address from the file first: it is served as uploaded.

## French
Fill the French fields. Where one is empty, the French site shows the English text and says so. Lists flag
entries with "French missing".

## Media
JPEG, PNG, WebP or PDF up to 10 MB. Images are re-encoded, which removes location and camera data; **PDF
files are stored unchanged**. Give images a description for screen readers, a caption if useful, and click on
the picture to choose what stays visible when it is cropped. **Replace** keeps every use of the file. A file in
use cannot be deleted; a file is visible to visitors only while published content shows it.

## Messages
Messages from the contact form stay until you delete them, unless a retention period is set
(`CONTACT_RETENTION_MONTHS`); the screen says which applies.
