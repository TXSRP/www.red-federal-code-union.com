/*
 * RedFCU website - Publishing book detail page.
 *
 * Reads ?slug= and shows one book from assets/data/books.json, falling back
 * to the built-in copy in assets/js/books.js when opened from file:// or
 * when the JSON file cannot be loaded. Free titles may show online reader
 * text and a downloadable PDF. Paid titles never render hosted files or
 * reader text and link to the author's external access route instead.
 * Optional cover images are allowed for free and paid titles and live under
 * assets/books/covers/. Entries are inserted with textContent only.
 * Nothing is sent anywhere.
 */
(function () {
  "use strict";

  var DATA_PATH = "assets/data/books.json";
  var MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  var ACCESS_LABELS = {
    online: "Online reading",
    pdf: "Downloadable PDF"
  };

  var loading = document.querySelector("[data-book-loading]");
  var errorBox = document.querySelector("[data-book-error]");
  var errorText = document.querySelector("[data-book-error-text]");
  var missing = document.querySelector("[data-book-missing]");
  var content = document.querySelector("[data-book-content]");

  if (!loading || !content) {
    return;
  }

  var titleOut = document.querySelector("[data-book-title]");
  var subtitleOut = document.querySelector("[data-book-subtitle]");
  var bylineOut = document.querySelector("[data-book-byline]");
  var badgesOut = document.querySelector("[data-book-badges]");
  var overviewSection = document.querySelector("[data-book-overview]");
  var coverWrap = document.querySelector("[data-book-cover-wrap]");
  var coverImage = document.querySelector("[data-book-cover]");
  var descriptionOut = document.querySelector("[data-book-description]");
  var longDescriptionOut = document.querySelector("[data-book-long-description]");
  var freeSection = document.querySelector("[data-book-free]");
  var freeSummary = document.querySelector("[data-book-free-summary]");
  var freeActions = document.querySelector("[data-book-actions]");
  var freeNote = document.querySelector("[data-book-free-note]");
  var paidSection = document.querySelector("[data-book-paid]");
  var paidPrice = document.querySelector("[data-book-price]");
  var paidNote = document.querySelector("[data-book-paid-note]");
  var paidActions = document.querySelector("[data-book-paid-actions]");
  var readerSection = document.querySelector("[data-book-reader-section]");
  var readerOut = document.querySelector("[data-book-reader]");
  var factsOut = document.querySelector("[data-book-facts]");
  var licenseLabelOut = document.querySelector("[data-book-license-label]");
  var licenseLinkOut = document.querySelector("[data-book-license-link]");
  var sourceOut = document.querySelector("[data-book-source]");

  function cleanText(value, max) {
    var text = String(value == null ? "" : value)
      .replace(/\r\n?/g, "\n")
      .trim();

    return max ? text.slice(0, max) : text;
  }

  function oneLine(value, max) {
    return cleanText(value, max).replace(/\s+/g, " ");
  }

  function make(tag, className, text) {
    var node = document.createElement(tag);

    if (className) {
      node.className = className;
    }

    if (text !== undefined && text !== null) {
      node.textContent = String(text);
    }

    return node;
  }

  function isRealDate(iso) {
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));

    if (!match) {
      return false;
    }

    var year = parseInt(match[1], 10);
    var month = parseInt(match[2], 10);
    var day = parseInt(match[3], 10);
    var date = new Date(Date.UTC(year, month - 1, day));

    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }

  function formatDate(iso) {
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));

    if (!match) {
      return String(iso);
    }

    var month = MONTHS[parseInt(match[2], 10) - 1];

    if (!month) {
      return String(iso);
    }

    return parseInt(match[3], 10) + " " + month + " " + match[1];
  }

  function humaniseSlug(value) {
    var text = cleanText(value).replace(/[-_]+/g, " ").trim();

    if (!text) {
      return "";
    }

    return text.replace(/\b[a-z]/g, function (letter) {
      return letter.toUpperCase();
    });
  }

  function isSafeLocalFile(value) {
    return /^(?!\/)(?!.*\.\.)[A-Za-z0-9._/-]+$/.test(value);
  }

  function isSafeHttpsUrl(value) {
    if (!/^https:\/\/[^\s]+$/i.test(value)) {
      return false;
    }

    try {
      var url = new window.URL(value);
      return url.protocol === "https:" && url.hostname.indexOf(".") !== -1;
    } catch (error) {
      return false;
    }
  }

  function isSafePaidUrl(value) {
    return (
      isSafeHttpsUrl(value) ||
      /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+(\?[^\s]*)?$/i.test(value)
    );
  }

  function isSafeLicenseUrl(value) {
    if (!value) {
      return true;
    }

    if (isSafeHttpsUrl(value)) {
      return true;
    }

    return (
      /^[a-z0-9-]+\.html(?:#[A-Za-z0-9_-]+)?$/i.test(value) ||
      value === "licensing.html"
    );
  }

  function sanitiseReader(value) {
    if (!Array.isArray(value)) {
      return [];
    }

    var out = [];

    for (var i = 0; i < value.length; i += 1) {
      var chapter = value[i];

      if (!chapter || typeof chapter !== "object") {
        continue;
      }

      var title = oneLine(chapter.title, 160);
      var paragraphs = [];
      var source = Array.isArray(chapter.paragraphs) ? chapter.paragraphs : [];

      for (var p = 0; p < source.length; p += 1) {
        var paragraph = cleanText(source[p], 8000);

        if (paragraph) {
          paragraphs.push(paragraph);
        }
      }

      if (title && paragraphs.length) {
        out.push({ title: title, paragraphs: paragraphs });
      }
    }

    return out;
  }

  function sanitiseBook(item) {
    if (!item || typeof item !== "object") {
      return null;
    }

    var slug = oneLine(item.slug, 80).toLowerCase();

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      return null;
    }

    var title = oneLine(item.title, 160);
    var author = oneLine(item.author, 120);
    var rights = oneLine(item.rights, 120) || author;
    var genre = oneLine(item.genre, 60);
    var language = oneLine(item.language, 40) || "English";
    var published = cleanText(item.published, 10);
    var description = cleanText(item.description, 1200);
    var pricing = item.pricing === "paid" ? "paid" : item.pricing === "free" ? "free" : "";

    if (
      !title ||
      !author ||
      !genre ||
      !pricing ||
      !isRealDate(published) ||
      !description
    ) {
      return null;
    }

    var accessSource = Array.isArray(item.access) ? item.access : [];
    var access = [];

    if (accessSource.indexOf("online") !== -1) {
      access.push("online");
    }

    if (accessSource.indexOf("pdf") !== -1) {
      access.push("pdf");
    }

    if (!access.length) {
      return null;
    }

    var license = oneLine(item.license, 60).toLowerCase() || "all-rights-reserved";
    var licenseLabel = oneLine(item.licenseLabel, 160) || humaniseSlug(license);
    var licenseUrl = cleanText(item.licenseUrl, 300);
    var cover = cleanText(item.cover, 300);

    if (!isSafeLicenseUrl(licenseUrl)) {
      licenseUrl = "";
    }

    var book = {
      slug: slug,
      title: title,
      subtitle: oneLine(item.subtitle, 200),
      author: author,
      rights: rights,
      genre: genre,
      language: language,
      published: published,
      description: description,
      longDescription: cleanText(item.longDescription, 8000),
      pricing: pricing,
      price: pricing === "paid" ? oneLine(item.price, 60) : "",
      access: access,
      license: license,
      licenseLabel: licenseLabel,
      licenseUrl: licenseUrl,
      cover: "",
      pdf: "",
      accessUrl: "",
      accessNote: "",
      reader: []
    };

    if (
      cover &&
      /^assets\/books\/covers\/[A-Za-z0-9._-]+\.(?:png|jpe?g|webp)$/i.test(cover) &&
      isSafeLocalFile(cover)
    ) {
      book.cover = cover;
    }

    if (pricing === "free") {
      var pdf = cleanText(item.pdf, 300);

      if (
        access.indexOf("pdf") !== -1 &&
        pdf &&
        /^assets\/books\/[A-Za-z0-9._-]+\.pdf$/i.test(pdf) &&
        isSafeLocalFile(pdf)
      ) {
        book.pdf = pdf;
      }

      if (access.indexOf("online") !== -1) {
        book.reader = sanitiseReader(item.reader);
      }
    } else {
      var accessUrl = cleanText(item.accessUrl, 300).replace(/\s+/g, "");

      if (isSafePaidUrl(accessUrl)) {
        book.accessUrl = accessUrl;
      }

      book.accessNote = cleanText(item.accessNote, 600);
    }

    return book;
  }

  function sanitiseBooks(data) {
    var source = data && Array.isArray(data.books) ? data.books : [];
    var out = [];

    for (var i = 0; i < source.length; i += 1) {
      var book = sanitiseBook(source[i]);

      if (book) {
        out.push(book);
      }
    }

    return out;
  }

  function slugFromQuery() {
    var search = String(window.location.search || "").replace(/^\?/, "");

    if (!search) {
      return "";
    }

    var parts = search.split("&");

    for (var i = 0; i < parts.length; i += 1) {
      var pair = parts[i].split("=");
      var key = decodeURIComponent(pair[0] || "").replace(/\+/g, " ");

      if (key !== "slug") {
        continue;
      }

      var raw = (pair.slice(1).join("=") || "").replace(/\+/g, " ");
      var value = "";

      try {
        value = decodeURIComponent(raw);
      } catch (error) {
        return "";
      }

      value = value.trim().toLowerCase();

      return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) ? value : "";
    }

    return "";
  }

  function addBadge(text, className) {
    badgesOut.appendChild(make("span", "book-badge " + className, text));
  }

  function addFact(label, value) {
    var group = make("div", "fact");
    group.appendChild(make("dt", "", label));
    group.appendChild(make("dd", "", value));
    factsOut.appendChild(group);
  }

  function accessLabels(book) {
    var out = [];

    for (var i = 0; i < book.access.length; i += 1) {
      var label = ACCESS_LABELS[book.access[i]];

      if (label) {
        out.push(label);
      }
    }

    return out;
  }

  function showOnly(node) {
    loading.hidden = true;
    if (errorBox) {
      errorBox.hidden = true;
    }
    if (missing) {
      missing.hidden = true;
    }
    content.hidden = true;

    if (node) {
      node.hidden = false;
    }
  }

  function renderReader(book) {
    readerOut.textContent = "";

    var toc = make("nav", "book-reader-toc");
    toc.setAttribute("aria-label", "Book contents");
    toc.appendChild(make("p", "book-reader-toc-title", "Contents"));
    var tocList = make("ol", "book-reader-toc-list");

    for (var t = 0; t < book.reader.length; t += 1) {
      var tocItem = make("li");
      var tocLink = make("a", "", book.reader[t].title);
      tocLink.href = "#book-section-" + (t + 1);
      tocItem.appendChild(tocLink);
      tocList.appendChild(tocItem);
    }

    toc.appendChild(tocList);
    readerOut.appendChild(toc);

    for (var c = 0; c < book.reader.length; c += 1) {
      var chapter = book.reader[c];
      var article = make("article", "book-reader-chapter");
      article.id = "book-section-" + (c + 1);
      article.appendChild(make("h3", "", chapter.title));

      for (var p = 0; p < chapter.paragraphs.length; p += 1) {
        article.appendChild(make("p", "", chapter.paragraphs[p]));
      }

      readerOut.appendChild(article);
    }
  }

  function renderActions(book) {
    freeActions.textContent = "";
    paidActions.textContent = "";

    if (book.pricing === "free") {
      if (book.reader.length && book.access.indexOf("online") !== -1) {
        var read = make("a", "btn btn-primary", "Read online");
        read.href = "#reader";
        read.addEventListener("click", function (event) {
          if (readerSection) {
            event.preventDefault();
            readerSection.scrollIntoView({ behavior: "smooth", block: "start" });
            readerSection.setAttribute("tabindex", "-1");
            readerSection.focus({ preventScroll: true });
          }
        });
        freeActions.appendChild(read);
      }

      if (book.pdf) {
        var pdf = make("a", "btn btn-secondary", "Download PDF");
        pdf.href = book.pdf;
        pdf.setAttribute("download", "");
        freeActions.appendChild(pdf);
      }

      var parts = [];
      var hasReader = book.reader.length && book.access.indexOf("online") !== -1;

      if (hasReader) {
        parts.push("online reading");
      }

      if (book.pdf) {
        parts.push("a downloadable PDF");
      }

      if (parts.length) {
        freeSummary.textContent =
          "This free title offers " + parts.join(" and ") + ".";
      } else {
        freeSummary.textContent =
          "This free listing states an access method, but no reader text or PDF file is currently supplied.";
      }

      if (book.accessNote) {
        freeNote.textContent = book.accessNote;
        freeNote.hidden = false;
      } else if (!parts.length) {
        freeNote.textContent =
          "Contact RedFCU staff if you need help with this listing.";
        freeNote.hidden = false;
      } else {
        freeNote.hidden = true;
      }

      freeSection.hidden = false;
      paidSection.hidden = true;
    } else {
      paidPrice.textContent = book.price ? book.price : "Price shown in listing";

      var note = book.accessNote
        ? book.accessNote
        : "The author handles purchase and restricted access outside RedFCU.";

      paidNote.textContent =
        "Access offered: " +
        accessLabels(book).join(" and ") +
        ". " +
        note;

      if (book.accessUrl) {
        var action = make("a", "btn btn-primary");

        if (/^mailto:/i.test(book.accessUrl)) {
          action.href = book.accessUrl;
          action.textContent = "Email the author about access";
        } else {
          action.href = book.accessUrl;
          action.target = "_blank";
          action.rel = "noopener";
          action.textContent = "Open author purchase page";
          action.appendChild(make("span", "ext", "\u2197"));
          action.appendChild(make("span", "sr-only", " (external site)"));
        }

        paidActions.appendChild(action);
      } else {
        paidActions.appendChild(
          make(
            "p",
            "book-access-note",
            "No external purchase or access link is currently supplied. Contact RedFCU staff for help with this listing."
          )
        );
      }

      freeSection.hidden = true;
      paidSection.hidden = false;
    }
  }

  function renderBook(book, sourceNote) {
    document.title = book.title + " - Publishing - RedFCU";

    if (titleOut) {
      titleOut.textContent = book.title;
    }

    if (subtitleOut) {
      subtitleOut.textContent = book.subtitle || "";
      subtitleOut.hidden = !book.subtitle;
    }

    if (bylineOut) {
      bylineOut.textContent =
        book.rights && book.rights.toLowerCase() !== book.author.toLowerCase()
          ? "By " + book.author + " \u00b7 Rights held by " + book.rights
          : "By " + book.author;
    }

    badgesOut.textContent = "";

    addBadge(
      book.pricing === "free" ? "Free" : book.price ? "Paid \u00b7 " + book.price : "Paid",
      book.pricing === "free" ? "book-badge-free" : "book-badge-paid"
    );

    var labels = accessLabels(book);

    for (var i = 0; i < labels.length; i += 1) {
      addBadge(labels[i], "book-badge-access");
    }

    addBadge(book.licenseLabel, "book-badge-license");

    if (coverWrap && coverImage) {
      if (book.cover) {
        coverImage.src = book.cover;
        coverImage.alt = "Cover of " + book.title;
        coverWrap.hidden = false;
        if (overviewSection) {
          overviewSection.classList.add("has-cover");
        }
      } else {
        coverImage.removeAttribute("src");
        coverImage.alt = "";
        coverWrap.hidden = true;
        if (overviewSection) {
          overviewSection.classList.remove("has-cover");
        }
      }
    }

    descriptionOut.textContent = book.description;

    if (book.longDescription) {
      longDescriptionOut.textContent = book.longDescription;
      longDescriptionOut.hidden = false;
    } else {
      longDescriptionOut.hidden = true;
    }

    renderActions(book);

    var showReader =
      book.pricing === "free" &&
      book.access.indexOf("online") !== -1 &&
      book.reader.length > 0;

    if (readerSection) {
      readerSection.hidden = !showReader;
      readerSection.id = "reader";
    }

    if (showReader) {
      renderReader(book);
    } else {
      readerOut.textContent = "";
    }

    factsOut.textContent = "";
    addFact("Author", book.author);
    addFact("Rights holder", book.rights);
    addFact("Genre", book.genre);
    addFact("Language", book.language);
    addFact("Published", formatDate(book.published));
    addFact("Pricing", book.pricing === "free" ? "Free" : book.price ? "Paid: " + book.price : "Paid");
    addFact("Access", labels.join(", "));
    addFact("License", book.licenseLabel);

    if (licenseLabelOut) {
      licenseLabelOut.textContent = book.licenseLabel;
    }

    if (licenseLinkOut) {
      licenseLinkOut.textContent = "";

      if (book.licenseUrl) {
        var link = make("a", "", "Read the license text");

        if (isSafeHttpsUrl(book.licenseUrl)) {
          link.href = book.licenseUrl;
          link.target = "_blank";
          link.rel = "noopener";
          link.appendChild(make("span", "ext", "\u2197"));
          link.appendChild(make("span", "sr-only", " (external site)"));
        } else {
          link.href = book.licenseUrl;
        }

        licenseLinkOut.appendChild(link);
      } else {
        licenseLinkOut.textContent = "No public license link is supplied.";
      }
    }

    if (sourceOut) {
      sourceOut.textContent = sourceNote || "";
    }

    showOnly(content);
  }

  function showError() {
    if (errorText) {
      errorText.textContent =
        "The directory data could not be loaded from " +
        DATA_PATH +
        " or the built-in copy. Open the published site or check both files.";
    }

    showOnly(errorBox);
  }

  function showMissing() {
    document.title = "Book not found - Publishing - RedFCU";

    if (titleOut) {
      titleOut.textContent = "Book listing";
    }

    if (subtitleOut) {
      subtitleOut.hidden = true;
    }

    if (bylineOut) {
      bylineOut.textContent = "";
    }

    badgesOut.textContent = "";
    showOnly(missing);
  }

  function handleData(data, sourceNote) {
    var slug = slugFromQuery();

    if (!slug) {
      showMissing();
      return;
    }

    var list = sanitiseBooks(data);

    for (var i = 0; i < list.length; i += 1) {
      if (list[i].slug === slug) {
        renderBook(list[i], sourceNote);
        return;
      }
    }

    showMissing();
  }

  function loadEmbedded(note) {
    var embedded = window.REDFCU_BOOKS;

    if (!embedded || !Array.isArray(embedded.books)) {
      showError();
      return;
    }

    handleData(embedded, note);
  }

  function load() {
    loading.hidden = false;

    if (errorBox) {
      errorBox.hidden = true;
    }

    if (missing) {
      missing.hidden = true;
    }

    content.hidden = true;

    if (window.location.protocol === "file:") {
      loadEmbedded(
        "Built-in copy: this page is open from file://, so the browser may block reading " +
          DATA_PATH +
          ". The published site loads the JSON file directly."
      );
      return;
    }

    if (typeof window.fetch !== "function") {
      loadEmbedded("Built-in copy: this browser does not support fetch, so the JSON file cannot be read.");
      return;
    }

    window
      .fetch(DATA_PATH, { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) {
          throw new Error("HTTP " + response.status);
        }

        return response.json();
      })
      .then(function (data) {
        handleData(data, "Loaded from " + DATA_PATH + ".");
      })
      .catch(function () {
        loadEmbedded(
          "Built-in copy: " +
            DATA_PATH +
            " could not be loaded, so the embedded copy in assets/js/books.js is shown."
        );
      });
  }

  load();
})();
