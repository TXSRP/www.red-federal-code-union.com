/*
 * RedFCU website - Publishing application form.
 *
 * The form sends nothing. It validates the answers in this browser, builds a
 * JSON file, and offers it as a download. The applicant then sends that file
 * to a staff member themselves. The staff-side reader lives in staff.js.
 */
(function () {
  "use strict";

  var form = document.querySelector("[data-apply-form]");

  if (!form) {
    return;
  }

  var resultPanel = document.querySelector("[data-apply-result]");
  var errorBox = document.querySelector("[data-apply-errors]");
  var errorCount = document.querySelector("[data-apply-error-count]");
  var errorList = document.querySelector("[data-apply-error-list]");
  var msg = document.querySelector("[data-apply-msg]");
  var resultMsg = document.querySelector("[data-apply-result-msg]");
  var fileNameOut = document.querySelector("[data-apply-file]");

  var lastJSON = "";
  var lastFileName = "";

  var MAX = {
    name: 120,
    discord: 80,
    discordId: 36,
    bookTitle: 120,
    bookSubtitle: 160,
    authorName: 120,
    rightsHolder: 120,
    genre: 60,
    language: 40,
    description: 600,
    longDescription: 3000,
    evidence: 4000,
    price: 40,
    accessUrl: 300,
    accessNote: 500,
    licenseOther: 80,
    notes: 2000
  };

  var ROLES = ["author", "co-author", "rights-holder", "authorized-representative"];
  var LICENSES = [
    "all-rights-reserved",
    "cc-by-4.0",
    "cc-by-sa-4.0",
    "cc-by-nc-4.0",
    "cc-by-nc-sa-4.0",
    "cc-by-nd-4.0",
    "cc-by-nc-nd-4.0",
    "cc0-1.0",
    "rfcful-1.0",
    "other"
  ];

  var REQUIRED_CHECKS = [
    "confirmAccurate",
    "confirmAuthority",
    "confirmRights",
    "confirmLicenseChoice",
    "confirmAccessPricing",
    "confirmDecision",
    "confirmAgreement"
  ];

  function value(id) {
    var node = document.getElementById(id);
    return node ? String(node.value || "").trim() : "";
  }

  function setMessage(node, text, ok) {
    if (!node) {
      return;
    }

    node.textContent = text || "";
    node.classList.toggle("is-ok", Boolean(ok));
  }

  function checked(name) {
    var node = form.querySelector('input[name="' + name + '"]');
    return Boolean(node && node.checked);
  }

  function checkedValue(name) {
    var boxes = form.querySelectorAll('input[name="' + name + '"]:checked');
    var out = [];

    for (var i = 0; i < boxes.length; i += 1) {
      out.push(boxes[i].value);
    }

    return out;
  }

  function isHttpsUrl(text) {
    if (!/^https:\/\/[^\s]+$/i.test(text)) {
      return false;
    }

    try {
      var url = new window.URL(text);
      return url.protocol === "https:" && url.hostname.indexOf(".") !== -1;
    } catch (error) {
      return false;
    }
  }

  function isPaidAccessUrl(text) {
    return isHttpsUrl(text) || /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+(?:\?[^\s]*)?$/i.test(text);
  }

  function isUserId(text) {
    /* Discord IDs are numeric. Yapin IDs are UUIDs, for example
       8a2c94c1-de91-4e73-a425-dfd178c390dc. */
    return (
      /^\d{5,25}$/.test(text) ||
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(text)
    );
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

  function todayISO() {
    var now = new Date();
    return (
      now.getFullYear() +
      "-" +
      pad(now.getMonth() + 1, 2) +
      "-" +
      pad(now.getDate(), 2)
    );
  }

  function validate() {
    var errors = [];
    var name = value("applicant-name");
    var discord = value("applicant-discord");
    var discordId = value("applicant-discord-id");
    var role = value("applicant-role");
    var bookTitle = value("book-title");
    var bookSubtitle = value("book-subtitle");
    var authorName = value("author-name");
    var rightsHolder = value("rights-holder");
    var genre = value("book-genre");
    var language = value("book-language");
    var published = value("published-date");
    var description = value("book-description");
    var longDescription = value("book-long-description");
    var evidence = value("evidence");
    var pricing = value("book-pricing");
    var price = value("book-price");
    var license = value("book-license");
    var licenseOther = value("book-license-other");
    var accessUrl = value("book-access-url");
    var accessNote = value("book-access-note");
    var notes = value("notes");
    var access = checkedValue("access");

    if (!name) {
      errors.push({ id: "applicant-name", text: "Enter your name or handle." });
    } else if (name.length > MAX.name) {
      errors.push({ id: "applicant-name", text: "Keep the name to " + MAX.name + " characters or fewer." });
    }

    if (!discord) {
      errors.push({ id: "applicant-discord", text: "Enter your Yapin or Discord username." });
    } else if (discord.length > MAX.discord) {
      errors.push({ id: "applicant-discord", text: "Keep the Yapin or Discord username to " + MAX.discord + " characters or fewer." });
    } else if (/^https?:\/\//i.test(discord)) {
      errors.push({ id: "applicant-discord", text: "Enter a username, not a web address." });
    }

    if (discordId && !isUserId(discordId)) {
      errors.push({
        id: "applicant-discord-id",
        text: "Use a numeric Discord ID, or a Yapin ID in the form 8a2c94c1-de91-4e73-a425-dfd178c390dc."
      });
    }

    if (ROLES.indexOf(role) === -1) {
      errors.push({ id: "applicant-role", text: "Choose your role for this book." });
    }

    if (!bookTitle) {
      errors.push({ id: "book-title", text: "Enter the book title." });
    } else if (bookTitle.length > MAX.bookTitle) {
      errors.push({ id: "book-title", text: "Keep the title to " + MAX.bookTitle + " characters or fewer." });
    }

    if (bookSubtitle.length > MAX.bookSubtitle) {
      errors.push({ id: "book-subtitle", text: "Keep the subtitle to " + MAX.bookSubtitle + " characters or fewer." });
    }

    if (!authorName) {
      errors.push({ id: "author-name", text: "Enter the author name shown on the listing." });
    } else if (authorName.length > MAX.authorName) {
      errors.push({ id: "author-name", text: "Keep the author name to " + MAX.authorName + " characters or fewer." });
    }

    if (!rightsHolder) {
      errors.push({ id: "rights-holder", text: "Enter the rights holder." });
    } else if (rightsHolder.length > MAX.rightsHolder) {
      errors.push({ id: "rights-holder", text: "Keep the rights holder to " + MAX.rightsHolder + " characters or fewer." });
    }

    if (!genre) {
      errors.push({ id: "book-genre", text: "Enter a genre for the book." });
    } else if (genre.length > MAX.genre) {
      errors.push({ id: "book-genre", text: "Keep the genre to " + MAX.genre + " characters or fewer." });
    }

    if (!language) {
      errors.push({ id: "book-language", text: "Enter the book language." });
    } else if (language.length > MAX.language) {
      errors.push({ id: "book-language", text: "Keep the language to " + MAX.language + " characters or fewer." });
    }

    if (!published) {
      errors.push({ id: "published-date", text: "Enter the publication date shown on the listing." });
    } else if (!isRealDate(published)) {
      errors.push({ id: "published-date", text: "Use a real date in the form YYYY-MM-DD." });
    } else if (published > todayISO()) {
      errors.push({ id: "published-date", text: "The publication date cannot be in the future." });
    }

    if (!description) {
      errors.push({ id: "book-description", text: "Enter a short description." });
    } else if (description.length < 20) {
      errors.push({ id: "book-description", text: "Add a little more detail. The short description needs at least 20 characters." });
    } else if (description.length > MAX.description) {
      errors.push({ id: "book-description", text: "Keep the short description to " + MAX.description + " characters or fewer." });
    }

    if (longDescription.length > MAX.longDescription) {
      errors.push({ id: "book-long-description", text: "Keep the longer description to " + MAX.longDescription + " characters or fewer." });
    }

    if (!evidence) {
      errors.push({ id: "evidence", text: "Add ownership or authorization evidence." });
    } else if (evidence.length < 10) {
      errors.push({ id: "evidence", text: "Add a little more detail, such as a link and what it shows." });
    } else if (evidence.length > MAX.evidence) {
      errors.push({ id: "evidence", text: "Keep the evidence to " + MAX.evidence + " characters or fewer." });
    }

    if (pricing !== "free" && pricing !== "paid") {
      errors.push({ id: "book-pricing", text: "Choose free or paid." });
    }

    if (pricing === "paid") {
      if (!price) {
        errors.push({ id: "book-price", text: "Enter the price to show on the listing." });
      } else if (price.length > MAX.price) {
        errors.push({ id: "book-price", text: "Keep the price to " + MAX.price + " characters or fewer." });
      }
    }

    if (LICENSES.indexOf(license) === -1) {
      errors.push({ id: "book-license", text: "Choose the license for the book." });
    } else if (license === "other") {
      if (!licenseOther) {
        errors.push({ id: "book-license-other", text: "Name the license to show on the listing." });
      } else if (licenseOther.length > MAX.licenseOther) {
        errors.push({ id: "book-license-other", text: "Keep the license name to " + MAX.licenseOther + " characters or fewer." });
      }
    }

    if (access.length === 0) {
      errors.push({ id: "access-field", text: "Choose at least one access method." });
    }

    if (pricing === "paid") {
      if (!accessUrl) {
        errors.push({ id: "book-access-url", text: "Enter a purchase or access link for the paid title." });
      } else if (accessUrl.length > MAX.accessUrl) {
        errors.push({ id: "book-access-url", text: "Keep the link to " + MAX.accessUrl + " characters or fewer." });
      } else if (!isPaidAccessUrl(accessUrl)) {
        errors.push({
          id: "book-access-url",
          text: "Use a full https:// address or a mailto: email address."
        });
      }
    }

    if (accessNote.length > MAX.accessNote) {
      errors.push({ id: "book-access-note", text: "Keep the access note to " + MAX.accessNote + " characters or fewer." });
    }

    if (notes.length > MAX.notes) {
      errors.push({ id: "notes", text: "Keep the notes to " + MAX.notes + " characters or fewer." });
    }

    for (var i = 0; i < REQUIRED_CHECKS.length; i += 1) {
      if (!checked(REQUIRED_CHECKS[i])) {
        errors.push({ id: "confirmations-field", text: "All seven confirmations are required." });
        break;
      }
    }

    return {
      ok: errors.length === 0,
      errors: errors,
      data: {
        name: name,
        discord: discord,
        discordId: discordId,
        role: role,
        bookTitle: bookTitle,
        bookSubtitle: bookSubtitle,
        authorName: authorName,
        rightsHolder: rightsHolder,
        genre: genre,
        language: language,
        published: published,
        description: description,
        longDescription: longDescription,
        evidence: evidence,
        pricing: pricing,
        price: pricing === "paid" ? price : "",
        access: access,
        accessUrl: pricing === "paid" ? accessUrl : "",
        accessNote: pricing === "paid" ? accessNote : "",
        license: license,
        licenseOther: license === "other" ? licenseOther : "",
        notes: notes
      }
    };
  }

  function errorNode(id) {
    return document.querySelector('[data-error-for="' + id + '"]');
  }

  function fieldNode(id) {
    return document.getElementById(id);
  }

  function fieldIdFor(event) {
    var target = event.target;

    if (!target) {
      return "";
    }

    if (target.type === "checkbox") {
      return target.name === "access" ? "access-field" : "confirmations-field";
    }

    return target.id || "";
  }

  function clearFieldError(id) {
    var error = errorNode(id);
    var field = fieldNode(id);

    if (error) {
      error.textContent = "";
    }

    if (field) {
      field.removeAttribute("aria-invalid");

      if (field.querySelectorAll) {
        field.querySelectorAll("input, select, textarea").forEach(function (input) {
          input.removeAttribute("aria-invalid");
        });
      }
    }

    if (errorList) {
      errorList.querySelectorAll("[data-summary-for]").forEach(function (link) {
        if (link.getAttribute("data-summary-for") === id) {
          link.parentNode.remove();
        }
      });

      if (!errorList.children.length && errorBox) {
        errorBox.hidden = true;
      } else if (errorCount) {
        errorCount.textContent =
          errorList.children.length === 1
            ? "1 field needs attention."
            : errorList.children.length + " fields need attention.";
      }
    }
  }

  function clearErrors() {
    form.querySelectorAll("[data-error-for]").forEach(function (node) {
      node.textContent = "";
    });

    form.querySelectorAll("[aria-invalid]").forEach(function (node) {
      node.removeAttribute("aria-invalid");
    });

    if (errorList) {
      errorList.textContent = "";
    }

    if (errorBox) {
      errorBox.hidden = true;
    }
  }

  function showErrors(errors) {
    clearErrors();

    if (!errorBox || !errorList) {
      return;
    }

    errors.forEach(function (error) {
      var node = errorNode(error.id);
      var field = fieldNode(error.id);

      if (node) {
        node.textContent = error.text;
      }

      if (field) {
        field.setAttribute("aria-invalid", "true");

        if (!field.matches("input, select, textarea")) {
          field.querySelectorAll("input, select, textarea").forEach(function (input) {
            input.setAttribute("aria-invalid", "true");
          });
        }
      }

      var item = document.createElement("li");
      var link = document.createElement("a");
      var label = fieldLabel(error.id);

      link.href = "#" + error.id;
      link.textContent = label + ": " + error.text;
      link.setAttribute("data-summary-for", error.id);
      link.addEventListener("click", function (event) {
        event.preventDefault();
        focusField(error.id);
      });

      item.appendChild(link);
      errorList.appendChild(item);
    });

    if (errorCount) {
      errorCount.textContent =
        errors.length === 1 ? "1 field needs attention." : errors.length + " fields need attention.";
    }

    errorBox.hidden = false;
    errorBox.focus();
  }

  function fieldLabel(id) {
    var labels = {
      "applicant-name": "Your name or handle",
      "applicant-discord": "Yapin or Discord username",
      "applicant-discord-id": "Discord or Yapin user ID",
      "applicant-role": "Your role",
      "book-title": "Book title",
      "book-subtitle": "Subtitle",
      "author-name": "Author name shown on the listing",
      "rights-holder": "Rights holder",
      "book-genre": "Genre",
      "book-language": "Language",
      "published-date": "Publication date",
      "book-description": "Short description",
      "book-long-description": "Longer description",
      evidence: "Ownership or authorization evidence",
      "book-pricing": "Pricing",
      "book-price": "Price shown on the listing",
      "book-license": "License",
      "book-license-other": "Other license name",
      "access-field": "Access method offered",
      "book-access-url": "Author purchase or access link",
      "book-access-note": "Paid access note",
      notes: "Anything else",
      "confirmations-field": "Confirmations"
    };

    return labels[id] || "This field";
  }

  function focusField(id) {
    var field = fieldNode(id);

    if (!field) {
      return;
    }

    if (field.matches("input, select, textarea")) {
      field.focus();
      return;
    }

    var first = field.querySelector("input, select, textarea");

    if (first && !first.disabled && !first.hidden) {
      first.focus();
      return;
    }

    field.focus();
  }

  function pad(number, length) {
    var text = String(number);

    while (text.length < length) {
      text = "0" + text;
    }

    return text;
  }

  function slug(text) {
    var out = String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40);

    return out || "application";
  }

  function buildApplication(data) {
    var now = new Date();

    return {
      type: "redfcu.publishing.application",
      version: 1,
      created: now.toISOString(),
      note: "Unsigned self-reported application. RedFCU staff must confirm the sender, the book, the ownership or authorization evidence, and the pricing, access, and license details before accepting it.",
      application: {
        name: data.name,
        discord: data.discord,
        discordId: data.discordId,
        role: data.role,
        bookTitle: data.bookTitle,
        subtitle: data.bookSubtitle,
        authorName: data.authorName,
        rightsHolder: data.rightsHolder,
        genre: data.genre,
        language: data.language,
        published: data.published,
        description: data.description,
        longDescription: data.longDescription,
        evidence: data.evidence,
        pricing: data.pricing,
        price: data.price,
        access: data.access,
        accessUrl: data.accessUrl,
        accessNote: data.accessNote,
        license: data.license,
        licenseOther: data.licenseOther,
        notes: data.notes
      },
      confirmations: {
        accurate: checked("confirmAccurate"),
        authority: checked("confirmAuthority"),
        rights: checked("confirmRights"),
        licenseChoice: checked("confirmLicenseChoice"),
        accessPricing: checked("confirmAccessPricing"),
        mayDecline: checked("confirmDecision"),
        agreement: checked("confirmAgreement")
      }
    };
  }

  function makeFileName(bookTitle) {
    var now = new Date();
    var stamp =
      now.getUTCFullYear() +
      pad(now.getUTCMonth() + 1, 2) +
      pad(now.getUTCDate(), 2);

    return "redfcu-publishing-application-" + slug(bookTitle) + "-" + stamp + ".json";
  }

  function download(text, fileName) {
    if (!window.Blob || !window.URL || !window.URL.createObjectURL) {
      return false;
    }

    var blob = new window.Blob([text], { type: "application/json" });
    var link = document.createElement("a");

    link.href = window.URL.createObjectURL(blob);
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.setTimeout(function () {
      window.URL.revokeObjectURL(link.href);
    }, 1000);

    return true;
  }

  function showResult(ok) {
    if (!resultPanel) {
      return;
    }

    if (fileNameOut) {
      fileNameOut.textContent = lastFileName;
    }

    resultPanel.hidden = false;
    resultPanel.focus();
    setMessage(
      resultMsg,
      ok
        ? "Download started. If no file appears, use \u201cCopy JSON instead\u201d."
        : "This browser cannot download files from a page. Use \u201cCopy JSON instead\u201d.",
      ok
    );
  }

  function copyText(text, done, failed) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, failed);
      return;
    }

    failed();
  }

  function updateCounts() {
    form.querySelectorAll("[data-count-for]").forEach(function (node) {
      var field = document.getElementById(node.getAttribute("data-count-for"));
      node.textContent = field ? String(field.value.length) : "0";
    });
  }

  function syncConditional() {
    var pricing = value("book-pricing");
    var license = value("book-license");

    form.querySelectorAll("[data-show-when]").forEach(function (block) {
      var parts = String(block.getAttribute("data-show-when")).split(":");
      var current = parts[0] === "pricing" ? pricing : license;
      var show = current === parts[1];

      block.hidden = !show;
      block.querySelectorAll("input, select, textarea").forEach(function (field) {
        field.disabled = !show;
      });
    });
  }

  function onSubmit(event) {
    event.preventDefault();

    var result = validate();

    if (!result.ok) {
      showErrors(result.errors);

      if (resultPanel) {
        resultPanel.hidden = true;
      }

      setMessage(msg, "The application was not created. Fix the highlighted fields first.");
      return;
    }

    clearErrors();
    lastJSON = JSON.stringify(buildApplication(result.data), null, 2) + "\n";
    lastFileName = makeFileName(result.data.bookTitle);

    var started = download(lastJSON, lastFileName);

    setMessage(
      msg,
      started
        ? "Application file created. Send it to a RedFCU staff member."
        : "Application file created in this browser. Copy the JSON instead.",
      true
    );

    showResult(started);
  }

  function onClear() {
    form.reset();
    clearErrors();
    setMessage(msg, "");
    setMessage(resultMsg, "");

    if (resultPanel) {
      resultPanel.hidden = true;
    }

    lastJSON = "";
    lastFileName = "";
    syncConditional();
    updateCounts();

    var first = document.getElementById("applicant-name");

    if (first) {
      first.focus();
    }
  }

  function onDownloadAgain() {
    if (!lastJSON) {
      setMessage(resultMsg, "There is no application to download. Fill out the form first.");
      return;
    }

    var started = download(lastJSON, lastFileName);
    setMessage(
      resultMsg,
      started ? "Download started again." : "This browser cannot download files. Copy the JSON instead.",
      started
    );
  }

  function onCopy() {
    if (!lastJSON) {
      setMessage(resultMsg, "There is no application to copy. Fill out the form first.");
      return;
    }

    copyText(
      lastJSON,
      function () {
        setMessage(resultMsg, "JSON copied. Paste it into a message to staff, or save it as a .json file.", true);
      },
      function () {
        setMessage(resultMsg, "Copying is blocked in this browser. Download the file instead.");
      }
    );
  }

  form.addEventListener("submit", onSubmit);
  form.addEventListener("input", function (event) {
    updateCounts();

    var id = fieldIdFor(event);

    if (id) {
      clearFieldError(id);
    }

    var remaining = form.querySelectorAll("[data-error-for]:not(:empty)");

    if (!remaining.length && errorBox) {
      errorBox.hidden = true;
    }
  });

  form.addEventListener("change", function (event) {
    syncConditional();

    var id = fieldIdFor(event);

    if (id) {
      clearFieldError(id);
    }
  });

  var clearButton = document.querySelector("[data-apply-clear]");
  var againButton = document.querySelector("[data-apply-again]");
  var copyButton = document.querySelector("[data-apply-copy]");

  if (clearButton) {
    clearButton.addEventListener("click", onClear);
  }

  if (againButton) {
    againButton.addEventListener("click", onDownloadAgain);
  }

  if (copyButton) {
    copyButton.addEventListener("click", onCopy);
  }

  syncConditional();
  updateCounts();
})();
