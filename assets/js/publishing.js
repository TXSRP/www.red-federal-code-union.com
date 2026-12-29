/*
 * RedFCU website - Publishing directory page.
 *
 * Reads assets/data/books.json and renders the public book directory with
 * search, filtering, and sorting. Falls back to the built-in copy in
 * assets/js/books.js when the page is opened from file:// or the JSON file
 * cannot be loaded. Optional cover images live under assets/books/covers/.
 * Entries are inserted with textContent only. Nothing is sent anywhere.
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

  var app = document.querySelector("[data-books-app]");

  if (!app) {
    return;
  }

  var search = app.querySelector("[data-books-search]");
  var genreSelect = app.querySelector("[data-books-filter-genre]");
  var pricingSelect = app.querySelector("[data-books-filter-pricing]");
  var accessSelect = app.querySelector("[data-books-filter-access]");
  var licenseSelect = app.querySelector("[data-books-filter-license]");
  var sortSelect = app.querySelector("[data-books-sort]");
  var resetButton = app.querySelector("[data-books-reset]");
  var emptyResetButton = app.querySelector("[data-books-empty-reset]");
  var countNode = app.querySelector("[data-books-count]");
  var sourceNode = app.querySelector("[data-books-source]");
  var loading = app.querySelector("[data-books-loading]");
  var empty = app.querySelector("[data-books-empty]");
  var error = app.querySelector("[data-books-error]");
  var errorText = app.querySelector("[data-books-error-text]");
  var listNode = app.querySelector("[data-books-list]");

  var books = [];
  var query = "";
  var genre = "all";
  var pricing = "all";
  var access = "all";
  var license = "all";
  var sort = "newest";
  var genreOptionsBuilt = false;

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

  function sanitiseBooks(data) {
    var source = data && Array.isArray(data.books) ? data.books : [];
    var out = [];
    var seen = {};

    for (var i = 0; i < source.length; i += 1) {
      var item = source[i];

      if (!item || typeof item !== "object") {
        continue;
      }

      var slug = oneLine(item.slug, 80).toLowerCase();

      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || seen[slug]) {
        continue;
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
        continue;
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
        continue;
      }

      var license = oneLine(item.license, 60).toLowerCase() || "all-rights-reserved";
      var licenseLabel =
        oneLine(item.licenseLabel, 160) || humaniseSlug(license);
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

      seen[slug] = true;
      out.push(book);
    }

    return out;
  }

  function labelsFor(book) {
    var accessLabels = [];

    for (var i = 0; i < book.access.length; i += 1) {
      var label = ACCESS_LABELS[book.access[i]];

      if (label) {
        accessLabels.push(label);
      }
    }

    return accessLabels;
  }

  function searchText(book) {
    return [
      book.title,
      book.subtitle,
      book.author,
      book.rights,
      book.genre,
      book.language,
      book.published,
      formatDate(book.published),
      book.description,
      book.longDescription,
      book.pricing,
      book.pricing === "free" ? "Free" : "Paid",
      book.price,
      book.license,
      book.licenseLabel,
      labelsFor(book).join(" ")
    ]
      .join(" ")
      .toLowerCase();
  }

  function filteredBooks() {
    var needle = query.trim().toLowerCase();

    return books.filter(function (book) {
      if (genre !== "all" && book.genre !== genre) {
        return false;
      }

      if (pricing !== "all" && book.pricing !== pricing) {
        return false;
      }

      if (access !== "all" && book.access.indexOf(access) === -1) {
        return false;
      }

      if (license !== "all" && book.license !== license) {
        return false;
      }

      if (!needle) {
        return true;
      }

      return searchText(book).indexOf(needle) !== -1;
    });
  }

  function sortBooks(list) {
    return list.slice().sort(function (left, right) {
      if (sort === "oldest" || sort === "newest") {
        if (left.published !== right.published) {
          var olderFirst = left.published < right.published;
          return sort === "oldest" ? (olderFirst ? -1 : 1) : olderFirst ? 1 : -1;
        }
      }

      if (sort === "author") {
        var leftAuthor = left.author.toLowerCase();
        var rightAuthor = right.author.toLowerCase();

        if (leftAuthor !== rightAuthor) {
          return leftAuthor < rightAuthor ? -1 : 1;
        }
      }

      var a = left.title.toLowerCase();
      var b = right.title.toLowerCase();

      if (a < b) {
        return -1;
      }

      return a > b ? 1 : 0;
    });
  }

  function addBadge(container, text, className) {
    container.appendChild(make("span", "book-badge " + className, text));
  }

  function bookUrl(book, hash) {
    return "book.html?slug=" + encodeURIComponent(book.slug) + (hash || "");
  }

  function buildCard(book) {
    var item = make("li", "book-card" + (book.cover ? " has-cover" : ""));
    item.id = "book-" + book.slug;

    if (book.cover) {
      var coverLink = make("a", "book-card-cover");
      coverLink.href = bookUrl(book);
      coverLink.tabIndex = -1;
      coverLink.setAttribute("aria-hidden", "true");

      var coverImage = document.createElement("img");
      coverImage.src = book.cover;
      coverImage.alt = "";
      coverImage.width = 1200;
      coverImage.height = 1800;
      coverImage.loading = "lazy";
      coverImage.decoding = "async";
      coverLink.appendChild(coverImage);
      item.appendChild(coverLink);
    }

    var cardBody = make("div", "book-card-body");
    var top = make("div", "book-card-top");
    var badges = make("div", "book-badges");

    addBadge(
      badges,
      book.pricing === "free" ? "Free" : book.price ? "Paid \u00b7 " + book.price : "Paid",
      book.pricing === "free" ? "book-badge-free" : "book-badge-paid"
    );

    var accessLabels = labelsFor(book);

    for (var a = 0; a < accessLabels.length; a += 1) {
      addBadge(badges, accessLabels[a], "book-badge-access");
    }

    addBadge(badges, book.licenseLabel, "book-badge-license");

    var date = make("time", "book-date", formatDate(book.published));
    date.setAttribute("datetime", book.published);

    top.appendChild(badges);
    top.appendChild(date);

    var title = make("h3", "book-card-title");
    var titleLink = make("a", "", book.title);
    titleLink.href = bookUrl(book);
    title.appendChild(titleLink);

    cardBody.appendChild(top);
    cardBody.appendChild(title);

    if (book.subtitle) {
      cardBody.appendChild(make("p", "book-subtitle", book.subtitle));
    }

    cardBody.appendChild(make("p", "book-card-byline", "By " + book.author));

    var description = make("p", "book-card-desc", book.description);
    cardBody.appendChild(description);

    var meta = make("dl", "book-card-meta");

    var genreGroup = make("div", "book-meta-pair");
    genreGroup.appendChild(make("dt", "", "Genre"));
    genreGroup.appendChild(make("dd", "", book.genre));
    meta.appendChild(genreGroup);

    var licenseGroup = make("div", "book-meta-pair");
    licenseGroup.appendChild(make("dt", "", "License"));
    licenseGroup.appendChild(make("dd", "", book.licenseLabel));
    meta.appendChild(licenseGroup);

    var rightsGroup = make("div", "book-meta-pair");
    rightsGroup.appendChild(make("dt", "", "Rights"));
    rightsGroup.appendChild(make("dd", "", book.rights));
    meta.appendChild(rightsGroup);

    cardBody.appendChild(meta);

    var actions = make("div", "book-card-actions");
    var view = make("a", "btn btn-secondary", "View listing");
    view.href = bookUrl(book);
    actions.appendChild(view);

    if (book.pricing === "free") {
      if (book.reader.length && book.access.indexOf("online") !== -1) {
        var read = make("a", "btn btn-secondary", "Read online");
        read.href = bookUrl(book, "#reader");
        actions.appendChild(read);
      }

      if (book.pdf) {
        var pdf = make("a", "btn btn-secondary", "Download PDF");
        pdf.href = book.pdf;
        pdf.setAttribute("download", "");
        actions.appendChild(pdf);
      }
    } else {
      var paid = make("a", "btn btn-primary", "Paid access details");
      paid.href = bookUrl(book, "#paid");
      actions.appendChild(paid);
    }

    cardBody.appendChild(actions);
    item.appendChild(cardBody);

    return item;
  }

  function buildOptions(select, allLabel, values) {
    if (!select) {
      return;
    }

    var current = select.value || "all";
    select.textContent = "";
    select.appendChild(make("option", "", allLabel)).value = "all";

    for (var i = 0; i < values.length; i += 1) {
      var option = make("option", "", values[i].label);
      option.value = values[i].value;
      select.appendChild(option);
    }

    var hasCurrent = false;

    for (var j = 0; j < select.options.length; j += 1) {
      if (select.options[j].value === current) {
        hasCurrent = true;
        break;
      }
    }

    select.value = hasCurrent ? current : "all";
  }

  function buildFilterOptions() {
    if (genreOptionsBuilt) {
      return;
    }

    var genreMap = {};
    var licenseMap = {};

    for (var i = 0; i < books.length; i += 1) {
      genreMap[books[i].genre] = books[i].genre;
      licenseMap[books[i].license] = books[i].licenseLabel;
    }

    var genres = Object.keys(genreMap).sort(function (a, b) {
      return a.toLowerCase() < b.toLowerCase() ? -1 : 1;
    });

    var licenses = Object.keys(licenseMap).sort(function (a, b) {
      return licenseMap[a].toLowerCase() < licenseMap[b].toLowerCase() ? -1 : 1;
    });

    buildOptions(
      genreSelect,
      "All genres",
      genres.map(function (value) {
        return { value: value, label: value };
      })
    );

    buildOptions(
      licenseSelect,
      "All licenses",
      licenses.map(function (value) {
        return { value: value, label: licenseMap[value] };
      })
    );

    genre = genreSelect && genreSelect.value ? genreSelect.value : "all";
    license = licenseSelect && licenseSelect.value ? licenseSelect.value : "all";
    genreOptionsBuilt = true;
  }

  function hideStates() {
    loading.hidden = true;
    empty.hidden = true;
    error.hidden = true;
    listNode.hidden = true;

    if (countNode) {
      countNode.textContent = "";
    }
  }

  function render() {
    var total = books.length;
    var visible = sortBooks(filteredBooks());

    hideStates();
    listNode.textContent = "";

    if (total === 0) {
      empty.hidden = false;
      return;
    }

    if (countNode) {
      countNode.textContent =
        "Showing " + visible.length + " of " + total + (total === 1 ? " book" : " books");
    }

    if (visible.length === 0) {
      empty.hidden = false;
      return;
    }

    for (var i = 0; i < visible.length; i += 1) {
      listNode.appendChild(buildCard(visible[i]));
    }

    listNode.hidden = false;
  }

  function applyData(data, sourceNote) {
    books = sanitiseBooks(data);
    genreOptionsBuilt = false;
    genre = "all";
    pricing = "all";
    access = "all";
    license = "all";

    if (genreSelect) {
      genreSelect.value = "all";
    }

    if (licenseSelect) {
      licenseSelect.value = "all";
    }

    if (sourceNode) {
      sourceNode.textContent = sourceNote || "";
    }

    buildFilterOptions();
    render();
  }

  function errorMessage() {
    return "The directory data could not be loaded from " + DATA_PATH + " or the built-in copy. Open the published site or check both files.";
  }

  function showError() {
    hideStates();

    if (errorText) {
      errorText.textContent = errorMessage();
    }

    error.hidden = false;
  }

  function loadEmbedded(note) {
    var embedded = window.REDFCU_BOOKS;

    if (!embedded || !Array.isArray(embedded.books)) {
      showError();
      return;
    }

    applyData(embedded, note);
  }

  function load() {
    hideStates();
    loading.hidden = false;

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
        applyData(data, "Loaded from " + DATA_PATH + ".");
      })
      .catch(function () {
        loadEmbedded(
          "Built-in copy: " +
            DATA_PATH +
            " could not be loaded, so the embedded copy in assets/js/books.js is shown."
        );
      });
  }

  function resetFilters() {
    if (search) {
      search.value = "";
    }

    if (genreSelect) {
      genreSelect.value = "all";
    }

    if (pricingSelect) {
      pricingSelect.value = "all";
    }

    if (accessSelect) {
      accessSelect.value = "all";
    }

    if (licenseSelect) {
      licenseSelect.value = "all";
    }

    if (sortSelect) {
      sortSelect.value = "newest";
    }

    query = "";
    genre = "all";
    pricing = "all";
    access = "all";
    license = "all";
    sort = "newest";
    render();

    if (search) {
      search.focus();
    }
  }

  if (search) {
    search.addEventListener("input", function () {
      query = search.value;
      render();
    });
  }

  if (genreSelect) {
    genreSelect.addEventListener("change", function () {
      genre = genreSelect.value;
      render();
    });
  }

  if (pricingSelect) {
    pricingSelect.addEventListener("change", function () {
      pricing = pricingSelect.value;
      render();
    });
  }

  if (accessSelect) {
    accessSelect.addEventListener("change", function () {
      access = accessSelect.value;
      render();
    });
  }

  if (licenseSelect) {
    licenseSelect.addEventListener("change", function () {
      license = licenseSelect.value;
      render();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener("change", function () {
      sort = sortSelect.value;
      render();
    });
  }

  if (resetButton) {
    resetButton.addEventListener("click", resetFilters);
  }

  if (emptyResetButton) {
    emptyResetButton.addEventListener("click", resetFilters);
  }

  load();
})();
