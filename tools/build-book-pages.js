/* Book share pages and sitemap — built from the book list.

   The book list in assets/js/books.js is the only source. Every title,
   cover, date and description on books/<id>.html comes from there, so a
   change in the list can never leave an old share page behind. The same
   run writes sitemap.xml (home page + all book pages), so Google always
   gets the right list of links.

   Usage (from the project root):
     node tools/build-book-pages.js           write the pages and the sitemap
     node tools/build-book-pages.js --check   report files that are out of date
*/

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const base = "https://themard.github.io/gayle-deguzman-author/";
const outDir = path.join(root, "books");
const sitemapFile = path.join(root, "sitemap.xml");

const checkOnly = process.argv.includes("--check");

function loadBooks() {
  const source = fs.readFileSync(path.join(root, "assets/js/books.js"), "utf8");
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(source + "\n;globalThis.BOOKS = BOOKS; globalThis.AUTHOR = AUTHOR;", ctx);
  if (!Array.isArray(ctx.BOOKS) || ctx.BOOKS.length === 0) {
    throw new Error("No books found in assets/js/books.js");
  }
  return { books: ctx.BOOKS, author: ctx.AUTHOR };
}

const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );

const flat = (s) => String(s || "").replace(/\s+/g, " ").trim();

const cut = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…");

function pageHTML(book, amazonStore, total) {
  const hasCover = Boolean(book.cover);
  const cover = hasCover ? base + book.cover : base + "assets/img/share-card.jpg";
  const width = hasCover ? 600 : 1200;
  const height = hasCover ? 900 : 630;
  const text = flat(book.desc || book.note || "");
  const aboutLabel = esc(book.label || "About the book");
  const aboutHTML = String(book.desc || book.note || "")
    .split(/\n\s*\n/)
    .map((para) => flat(para))
    .filter(Boolean)
    .map((para) => `      <p>${esc(para)}</p>`)
    .join("\n");
  const pageUrl = base + "books/" + book.id + ".html";
  const title = book.title + " — Gayle DeGuzman";
  const alt = hasCover ? "Cover of " + book.title + " by Gayle DeGuzman" : "Gayle DeGuzman novels";
  const coverFile = (width) => book.cover.replace(/\.jpg$/, "-" + width + ".webp");
  const img = hasCover
    ? `<img src="../${coverFile(480)}" srcset="${[400, 480, 600]
        .map((w) => "../" + coverFile(w) + " " + w + "w")
        .join(", ")}" sizes="min(240px, 60vw)" alt="${esc(alt)}" width="240" height="360" loading="eager" decoding="async">`
    : "";
  const meta = book.status === "coming"
    ? "Forthcoming"
    : book.date + " · " + (book.pages ? book.pages + " pages" : "Novel");

  // A book without a listing goes to her Amazon store, so the page never
  // sends a reader to a dead buy link.
  const buyHref = book.isbn
    ? "https://www.amazon.com/dp/" + encodeURIComponent(book.isbn)
    : amazonStore;
  const buyLabel = book.isbn ? "View on Amazon" : "See her books on Amazon";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(cut(text, 160))}">
  <link rel="canonical" href="${pageUrl}">

  <!-- Link preview card for this book -->
  <meta property="og:type" content="book">
  <meta property="og:site_name" content="Gayle DeGuzman">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(cut(text, 200))}">
  <meta property="og:url" content="${pageUrl}">
  <meta property="og:image" content="${cover}">
  <meta property="og:image:width" content="${width}">
  <meta property="og:image:height" content="${height}">
  <meta property="og:image:alt" content="${esc(alt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(cut(text, 200))}">
  <meta name="twitter:image" content="${cover}">

  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #f6efe4; color: #211a1e; font-family: Georgia, "Times New Roman", serif; text-align: center; }
    main { padding: 2rem 1.4rem; }
    img { width: min(240px, 60vw); height: auto; box-shadow: 0 20px 40px -18px rgba(33, 26, 30, 0.55); }
    h1 { font-size: 1.5rem; margin: 1.2rem 0 0.3rem; font-weight: 500; }
    p { margin: 0.2rem 0; color: #6b5b60; font-size: 0.95rem; }
    a { color: #6d2233; }
    .about { max-width: 34rem; margin: 1.6rem auto 0; text-align: left; }
    .about-label { margin: 0 0 0.6rem; font-size: 0.72rem; font-weight: normal; letter-spacing: 0.14em; text-transform: uppercase; color: #6d2233; }
    .about p { margin: 0 0 0.9rem; font-size: 1rem; line-height: 1.6; color: #4a3d42; }
    .actions { display: flex; flex-wrap: wrap; gap: 0.6rem; justify-content: center; margin: 1.5rem 0 1rem; }
    .btn { display: inline-block; padding: 0.7rem 1.3rem; border-radius: 999px; background: #6d2233; color: #f6efe4; text-decoration: none; font-size: 0.9rem; }
    .btn--ghost { background: transparent; color: #6d2233; border: 1px solid #6d2233; }
    .btn:hover, .btn:focus-visible { background: #55232b; }
    .btn--ghost:hover, .btn--ghost:focus-visible { background: #6d2233; color: #f6efe4; }
  </style>
</head>
<body>
  <main>
    ${img}
    <h1>${esc(book.title)}</h1>
    <p>${esc(meta)}</p>
    <div class="about">
      <h2 class="about-label">${aboutLabel}</h2>
${aboutHTML}
    </div>
    <p class="actions">
      <a class="btn" href="${esc(buyHref)}" target="_blank" rel="noopener">${buyLabel}</a>
      <a class="btn btn--ghost" href="../#books">See all ${total} books</a>
    </p>
    <p><a href="../?book=${book.id}">Open this book on Gayle's site</a></p>
  </main>
</body>
</html>
`;
}

function sitemapXML(books) {
  const urls = [
    { loc: base, priority: "1.0" },
    ...books.map((book) => ({
      loc: base + "books/" + book.id + ".html",
      priority: book.status === "coming" ? "0.6" : "0.8",
    })),
  ];
  const body = urls
    .map((url) => `  <url>\n    <loc>${esc(url.loc)}</loc>\n    <priority>${url.priority}</priority>\n  </url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

function main() {
  const { books, author } = loadBooks();
  const amazonStore = author.amazon;
  const total = books.length;
  const expected = new Map(
    books.map((book) => [book.id + ".html", pageHTML(book, amazonStore, total)])
  );
  const sitemap = sitemapXML(books);
  const sitemapChanged =
    !fs.existsSync(sitemapFile) || fs.readFileSync(sitemapFile, "utf8") !== sitemap;

  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  const existing = fs
    .readdirSync(outDir)
    .filter((name) => name.endsWith(".html"));

  const missing = [];
  const changed = [];
  const stale = existing.filter((name) => !expected.has(name));

  for (const [name, html] of expected) {
    const file = path.join(outDir, name);
    if (!fs.existsSync(file)) missing.push(name);
    else if (fs.readFileSync(file, "utf8") !== html) changed.push(name);
  }

  const problems = missing.length + changed.length + stale.length + (sitemapChanged ? 1 : 0);

  if (checkOnly) {
    if (problems === 0) {
      console.log(`OK: ${expected.size} book pages and sitemap.xml match the book list.`);
      return;
    }
    if (missing.length) console.log("Missing:", missing.join(", "));
    if (changed.length) console.log("Out of date:", changed.join(", "));
    if (stale.length) console.log("No longer in the book list:", stale.join(", "));
    if (sitemapChanged) console.log("Out of date: sitemap.xml");
    console.log("Run: node tools/build-book-pages.js");
    process.exitCode = 1;
    return;
  }

  for (const [name, html] of expected) {
    fs.writeFileSync(path.join(outDir, name), html);
  }
  for (const name of stale) fs.unlinkSync(path.join(outDir, name));
  if (sitemapChanged) fs.writeFileSync(sitemapFile, sitemap);

  console.log(
    `Book pages: ${expected.size} written (${changed.length} updated, ${missing.length} new, ${stale.length} removed). ` +
      `Sitemap: ${expected.size + 1} links, ${sitemapChanged ? "written" : "unchanged"}.`
  );
}

main();
