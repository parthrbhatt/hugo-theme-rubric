# Rubric

![A post in Rubric, in the light theme beside the dark theme](https://raw.githubusercontent.com/parthrbhatt/hugo-theme-rubric/main/images/light-and-dark.png)

**See it live at [parthbhatt.dev](https://parthbhatt.dev/).**

A quiet, typographic Hugo theme for personal sites: posts, projects and a
bookshelf. One ink on paper, a single vermilion accent, and a small mark for
every page, drawn from the page's own address.

- Posts with a contents list, margin notes, figures, video and copyable code
- Projects with status, stack and links
- Books shown as spines on a shelf, with a reading log
- Tag pages and a tag cloud
- Search (Pagefind), opened with ⌘K / Ctrl K or `/`
- Light and dark themes, following the system until a reader picks one
- A social card (preview image) for every page, drawn at build time
- The theme sets no cookies and loads no third-party scripts; fonts are self-hosted

![The books page in Rubric, in the light theme beside the dark theme](https://raw.githubusercontent.com/parthrbhatt/hugo-theme-rubric/main/images/books-light-and-dark.png)

Requires Hugo **0.146.0** or later. The standard edition is enough.

## Install

As a git submodule, into `themes/rubric/`:

```sh
git submodule add https://github.com/parthrbhatt/hugo-theme-rubric.git themes/rubric
```

Or as a Hugo Module (needs Go): run `hugo mod init github.com/you/your-site`, and use
`theme = "github.com/parthrbhatt/hugo-theme-rubric"` in place of `theme = "rubric"` below.

Then in `hugo.toml`:

```toml
baseURL = "https://example.com/"
title = "Your Name"
theme = "rubric"
capitalizeListTitles = false   # keep tags as written (otherwise "go" shows as "Go")

[params]
  description = "One line about the site."   # home page, meta description, home social card
  author = "Your Name"                       # footer "©" line, About page heading
  email = ""                                 # adds an Email link to the footer
  footerNote = ""                            # optional line in the footer, such as
                                             # "No cookies, no third-party scripts"
  themeCredit = true                         # "Hugo & Rubric" in the footer; false hides it
```

With no `menus.main`, the header links the posts, projects and books sections
that exist, by their titles, then the About page if there is one. Define
`[[menus.main]]` entries to choose the links yourself.

Recommended: addresses that don't contain dates, because each page's mark is
drawn from its address.

```toml
[permalinks]
  posts = "/posts/:contentbasename/"
  projects = "/projects/:contentbasename/"
  books = "/books/:contentbasename/"
```

## Content

The theme knows three kinds of section. Any of them can be left out.

| Section | Front matter |
|---|---|
| `content/posts/` | `title`, `date`, `description`, `tags`; `toc = false` hides the contents list; `mark = "/posts/old-address/"` keeps a mark after a move |
| `content/projects/` | as posts, plus `status` (`active`, `paused`, `done`), `stack = ["Go"]`, `since = "2025"`, `source` (URL), `writeup` (URL) |
| `content/books/` | `title`, `date` (finished), `author`, `status` (`read`, or `reading` for the current book), `rating` (1–5), `pages`, `color` (spine colour), `year` (when it came out; orders books with no date), `featured = true` (home page shelf), `description` (a line about your notes), `review_date` (when you published your notes; see below). `date` is optional |

Any page: `search = false` keeps it out of search. Other sections get a plain
list, newest first.

Each section is named on the site by its own title (set `title` in
`content/<section>/_index.md`). To use other folder names, say which section
plays which part; `""` turns a part off:

```toml
[params.sections]
  posts = "blog"       # content/blog/ gets the posts layout
  books = "reading"
  projects = ""        # no projects; a content/projects/ folder is a plain list
```

Tags must use the `tags` taxonomy (Hugo's default).

Each part's list page is drawn by `layouts/_partials/sections/<part>.html`;
copy one into your site's `layouts/` to change it.

### Home page

The home page lists your five newest posts. To list posts, projects and book
reviews together, newest first:

```toml
[params]
  homeFeed = true
```

A book joins the list when it has notes and a `review_date`, and a project when it
has a `date`. Older entries continue on `/page/2/` and so on, and the site's main RSS
feed carries the same entries.

### About and Colophon

Two optional pages have their own layouts:

- **About**: `layout = "about"`. The body is your introduction. Optional
  `lede` (a line under your name) and `[[params.links]]` rows with `k`, `v`
  and `url`. A "Now" list (latest post, active project, current book) and your
  most-used tags fill themselves in.
- **Colophon**: `layout = "colophon"`. Describes the marks, type and colours.
  Optional `[[params.built]]` rows (`k`, `v`) for "Built with", and
  `bodyTitle` for the heading above the page's text (default "Notes").

### Labels and other languages

Every label the theme shows is in `i18n/en.toml`. To change one, put the same
key in your site's `i18n/en.toml`:

```toml
keepReading = "Read on →"
```

For another language, copy the whole file to `i18n/<code>.toml` (for example
`fr.toml`), translate the values and set `defaultContentLanguage = "fr"`.
Month names follow the language; `dateFormat` and `monthFormat` set the order
(for example `"2 January 2006"` or `"January 2, 2006"`).

### Shortcodes

- `{{< figure src="diagram.svg" caption="…" >}}`: images, screenshots,
  GIFs and video, with an optional `dark` version. See
  `layouts/_shortcodes/figure.html` for all options.
- `{{< note >}}…{{< /note >}}`: a note in the right margin.

## Your logo, favicon and card

- **Logo:** by default, a mark drawn from your site's address. To use your
  own, add `layouts/_partials/logo.html` to your site.
- **Favicon:** add `static/favicon.svg` to your site.
- **Social card:** to show your logo on preview images, add a 48×48 PNG at
  `assets/og/logo.png`.

## Search

Search uses [Pagefind](https://pagefind.app/), which indexes the built site.
Run it after Hugo:

```sh
hugo --minify
npx pagefind --site public
```

Without that step the site works normally, and the search box says search
isn't available.

## Version in the footer

Set `HUGO_GIT_SHA` when building and the footer and Colophon show the short
commit, for example `HUGO_GIT_SHA=$(git rev-parse HEAD) hugo --minify`.
Without it they leave the version out.

## Fonts

Instrument Serif, Rubric Serif (a trimmed Source Serif 4) and Rubric Mono (a
trimmed IBM Plex Mono), all under the SIL Open Font License 1.1. See
`static/fonts/LICENSE.md` and the full licence in `static/fonts/OFL.txt`.

## Versions

Releases are tagged `v0.2.0` and so on (see the repository's Releases page):
the last number goes up for fixes, the middle one for new features or visible
changes. To use a particular version as a submodule:

```sh
git -C themes/rubric fetch --tags
git -C themes/rubric checkout v0.2.0
git commit -am "Use Rubric v0.2.0"
```

Releases are made with the Release workflow (Actions → Release → Run
workflow), which tags the latest commit on `main` and writes the release notes.
Every page names the theme's version in a `generator` tag. That number is set in
one extra commit, which only the tag has; on `main` it is always "unreleased".

## Try the example site

```sh
git clone https://github.com/parthrbhatt/hugo-theme-rubric.git
cd hugo-theme-rubric/exampleSite
hugo server --themesDir ../..
```

## Licence

MIT, see [LICENSE](LICENSE). The fonts are under the SIL Open Font License 1.1,
see [static/fonts/LICENSE.md](static/fonts/LICENSE.md).
