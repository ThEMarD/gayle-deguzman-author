(function () {
  "use strict";

  document.documentElement.classList.add("js");

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const esc = (str) =>
    String(str).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));

  const amazonUrl = (book) =>
    book.isbn ? `https://www.amazon.com/dp/${encodeURIComponent(book.isbn)}` : AUTHOR.amazon;

  /* ---------- Share links ---------- */

  const bookPageUrl = (id) =>
    `${location.origin}${location.pathname.replace(/[^/]*$/, "")}books/${encodeURIComponent(id)}.html`;

  function legacyCopy(text) {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.top = "-1000px";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (error) {
      ok = false;
    }
    field.remove();
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        () => true,
        () => legacyCopy(text)
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  function setBookInUrl(id) {
    const path = id
      ? `${location.pathname}?book=${encodeURIComponent(id)}`
      : location.pathname;
    history.replaceState(null, "", path + (location.hash || ""));
  }

  const published = BOOKS.filter((b) => b.status === "published");
  const coming = BOOKS.filter((b) => b.status === "coming");

  /* ---------- Covers ---------- */

  // Small WebP copies keep a phone from downloading the full 600px cover.
  const coverFile = (cover, width) => cover.replace(/\.jpg$/, `-${width}.webp`);
  const coverSet = (cover) =>
    [400, 480, 600].map((w) => `${coverFile(cover, w)} ${w}w`).join(", ");
  const COVER_SIZES = "(max-width: 720px) 46vw, (max-width: 1100px) 30vw, 300px";

  function coverHTML(book, eager, sizes = COVER_SIZES) {
    if (book.cover) {
      return `
      <span class="cover cover--photo">
        <img src="${esc(coverFile(book.cover, 480))}" srcset="${esc(coverSet(book.cover))}"
             sizes="${sizes}" alt="" width="600" height="900"
             loading="${eager ? "eager" : "lazy"}" decoding="async"${eager ? ' fetchpriority="high"' : ""}>
      </span>`;
    }

    return `
      <span class="cover" data-palette="${esc(book.palette || "wine")}">
        <span class="cover-kicker">A Novel</span>
        <span class="cover-mid">
          <span class="cover-rule"></span>
          <span class="cover-title">${esc(book.title)}</span>
        </span>
        <span class="cover-author">Gayle DeGuzman</span>
      </span>`;
  }

  /* ---------- Hero fan ---------- */

  const heroFan = $("#heroFan");
  if (heroFan) {
    ["love-unexpectedly", "after-all-these-years", "tomorrow-never-ends"].forEach((id) => {
      const book = BOOKS.find((b) => b.id === id);
      if (book) heroFan.insertAdjacentHTML("beforeend", coverHTML(book, true));
    });
  }

  /* ---------- Marquee ---------- */

  const marquee = $("#marquee");
  if (marquee) {
    const titles = published.map((b) => b.title);
    const strip = titles.map((t) => `<span>${esc(t)}</span>`).join("");
    marquee.innerHTML = strip + strip;
  }

  /* ---------- Stats ---------- */

  const statPublished = $("#statPublished");
  if (statPublished) statPublished.textContent = String(published.length);
  const statTotal = $("#statTotal");
  if (statTotal) statTotal.textContent = String(BOOKS.length);

  /* ---------- Book grid ---------- */

  const grid = $("#bookGrid");
  const countEl = $("#bookCount");
  const filters = $$(".filter");

  let activeFilter = "all";

  const cardOrder = [...published].reverse().concat(coming);

  function cardHTML(book, index) {
    const isComing = book.status === "coming";
    const meta = isComing
      ? `<span>Forthcoming</span>`
      : `<span>${book.year}</span>${book.pages ? `<span class="dot"></span><span>${book.pages} pages</span>` : ""}`;

    return `
      <button class="book-card" type="button" data-id="${esc(book.id)}" data-status="${book.status}"
              aria-haspopup="dialog" style="animation-delay:${Math.min(index * 28, 420)}ms">
        <span class="book-cover-wrap">
          ${isComing ? '<span class="badge">Coming soon</span>' : ""}
          ${coverHTML(book)}
        </span>
        <span class="book-title">${esc(book.title)}</span>
        <span class="book-meta">${meta}</span>
      </button>`;
  }

  function renderGrid() {
    if (!grid) return;
    const list = cardOrder.filter(
      (b) => activeFilter === "all" || b.status === activeFilter
    );
    grid.innerHTML = list.map(cardHTML).join("");
    if (countEl) {
      countEl.textContent =
        activeFilter === "all"
          ? `${published.length} in bookstores · ${coming.length} coming soon`
          : `${list.length} ${list.length === 1 ? "book" : "books"} shown`;
    }
  }

  filters.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeFilter = btn.dataset.filter;
      filters.forEach((b) => {
        const on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      renderGrid();
    });
  });

  renderGrid();

  /* ---------- Dialog ---------- */

  const dialog = $("#bookDialog");
  const dCover = $("#dialogCover");
  const dTitle = $("#dialogTitle");
  const dSub = $("#dialogSub");
  const dLabel = $("#dialogLabel");
  const dDesc = $("#dialogDesc");
  const dFacts = $("#dialogFacts");
  const dActions = $("#dialogActions");

  function openBook(book) {
    if (!dialog) return;

    dCover.innerHTML = coverHTML(book, true, "(max-width: 720px) 200px, 320px");
    dTitle.textContent = book.title;

    dSub.innerHTML =
      book.status === "coming"
        ? "<span>Forthcoming</span>"
        : [book.date, book.pages ? `${book.pages} pages` : ""]
            .filter(Boolean)
            .map((part) => `<span>${esc(part)}</span>`)
            .join('<span class="dot"></span>');

    const hasDesc = Boolean(book.desc);
    dLabel.textContent = hasDesc ? book.label || "About the book" : "";
    dDesc.textContent = hasDesc ? book.desc : book.note || "";
    dDesc.hidden = !hasDesc && !book.note;

    const facts = [];
    if (book.status !== "coming") {
      facts.push(["Published", book.date]);
      if (book.pages) facts.push(["Pages", `${book.pages}`]);
      if (book.formats) facts.push(["Formats", book.formats]);
    }
    dFacts.innerHTML = facts
      .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)
      .join("");
    dFacts.hidden = facts.length === 0;

    if (book.status === "coming") {
      dActions.innerHTML = `<a class="btn" href="mailto:${AUTHOR.email}?subject=${encodeURIComponent(
        "About " + book.title
      )}">Ask about this book</a>
        <button class="btn btn--ghost" type="button" data-copy-link>Copy link</button>`;
    } else {
      dActions.innerHTML = `
        <a class="btn" href="${amazonUrl(book)}" target="_blank" rel="noopener">View on Amazon
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 13 13 3M6 3h7v7" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </a>
        <a class="btn btn--ghost" href="#contact">Contact Gayle</a>
        <button class="btn btn--ghost" type="button" data-copy-link>Copy link</button>`;
    }

    dialog.dataset.book = book.id;
    setBookInUrl(book.id);
    dialog.showModal();
    document.body.style.overflow = "hidden";
  }

  grid?.addEventListener("click", (event) => {
    const card = event.target.closest(".book-card");
    if (!card) return;
    const book = BOOKS.find((b) => b.id === card.dataset.id);
    if (book) openBook(book);
  });

  $("#dialogClose")?.addEventListener("click", () => dialog.close());

  dialog?.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog?.addEventListener("close", () => {
    document.body.style.overflow = "";
    delete dialog.dataset.book;
    setBookInUrl(null);
  });

  dActions?.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-copy-link]");
    if (!btn || !dialog) return;
    const id = dialog.dataset.book;
    const link = id ? bookPageUrl(id) : location.href;
    copyText(link).then((ok) => {
      btn.textContent = ok ? "Link copied" : "Copy failed";
      btn.disabled = true;
      setTimeout(() => {
        btn.textContent = "Copy link";
        btn.disabled = false;
      }, 2200);
    });
  });

  /* ---------- Book link on load ---------- */

  const linkedId = new URLSearchParams(location.search).get("book");
  if (linkedId) {
    const linkedBook = BOOKS.find((b) => b.id === linkedId);
    if (linkedBook) openBook(linkedBook);
  }

  /* ---------- Header ---------- */

  const header = $(".site-header");
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle("is-stuck", window.scrollY > 24);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const nav = $("#nav");
  const navToggle = $("#navToggle");
  navToggle?.addEventListener("click", () => {
    const open = nav?.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(Boolean(open)));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  $$("#nav a").forEach((link) =>
    link.addEventListener("click", () => {
      nav?.classList.remove("is-open");
      navToggle?.setAttribute("aria-expanded", "false");
    })
  );

  /* ---------- Reveal ---------- */

  const revealEls = $$(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- Footer year ---------- */

  const yearEl = $("#copyrightYear");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
