/*
 * RedFCU website - Blacklisted users, companies, and other listing types.
 *
 * Reads assets/data/blacklist.json and renders the public list with search,
 * dynamic type filters, and status filters. Entries are inserted with
 * textContent only, so names, statuses, and reasons are always treated as
 * plain text. Nothing is sent anywhere.
 */
(function () {
  "use strict";

  var DATA_PATH = "assets/data/blacklist.json";
  var MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  var STATUS_CLASS = {
    "Blacklisted": "blacklisted",
    "Pending": "pending",
    "Blacklist Revoked": "revoked"
  };

  var app = document.querySelector("[data-blacklist-app]");

  if (!app) {
    return;
  }

  var toolbar = app.querySelector("[data-blacklist-toolbar]");
  var search = app.querySelector("[data-blacklist-search]");
  var statusButtons = app.querySelectorAll("[data-blacklist-status-filter]");
  var countNode = app.querySelector("[data-blacklist-count]");
  var loading = app.querySelector("[data-blacklist-loading]");
  var empty = app.querySelector("[data-blacklist-empty]");
  var error = app.querySelector("[data-blacklist-error]");
  var errorText = app.querySelector("[data-blacklist-error-text]");
  var retry = app.querySelector("[data-blacklist-retry]");
  var noResults = app.querySelector("[data-blacklist-noresults]");
  var resetButton = app.querySelector("[data-blacklist-reset]");
  var listNode = app.querySelector("[data-blacklist-list]");
  var filterGroup = app.querySelector('[role="group"][aria-label="Filter listings by type"]');

  var entries = [];
  var activeFilter = "all";
  var activeStatus = "all";
  var query = "";
  var knownTypeOrder = ["user", "company"];

  function cleanText(value) {
    return String(value == null ? "" : value)
      .replace(/\r\n?/g, "\n")
      .trim();
  }

  function normaliseType(value) {
    var text = cleanText(value).toLowerCase();

    if (text.length > 30 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(text)) {
      return "";
    }

    return text;
  }

  function typeLabel(type) {
    if (type === "user") {
      return "User";
    }

    if (type === "company") {
      return "Company";
    }

    var text = normaliseType(type);

    if (!text) {
      return "Listing";
    }

    return text
      .split("-")
      .map(function (part) {
        return part.charAt(0).toUpperCase() + part.slice(1);
      })
      .join(" ");
  }

  function typePluralLabel(type) {
    if (type === "user") {
      return "Users";
    }

    if (type === "company") {
      return "Companies";
    }

    return typeLabel(type) + "s";
  }

  function normaliseStatus(value) {
    var text = cleanText(value).toLowerCase().replace(/\s+/g, " ");

    if (text === "pending") {
      return "Pending";
    }

    if (text === "blacklist revoked" || text === "revoked") {
      return "Blacklist Revoked";
    }

    return "Blacklisted";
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

  function sanitiseEntries(data) {
    var source = data && Array.isArray(data.entries) ? data.entries : [];
    var out = [];

    for (var i = 0; i < source.length; i += 1) {
      var item = source[i];

      if (!item || typeof item !== "object") {
        continue;
      }

      var type = normaliseType(item.type);
      var name = cleanText(item.name).replace(/\s+/g, " ");
      var reason = cleanText(item.reason);
      var date = cleanText(item.date);
      var status = normaliseStatus(item.status);

      if (!type) {
        continue;
      }

      if (!name || !reason || !isRealDate(date)) {
        continue;
      }

      out.push({
        type: type,
        name: name.slice(0, 80),
        status: status,
        reason: reason.slice(0, 1000),
        date: date
      });
    }

    return out;
  }

  function sortEntries(list) {
    return list.slice().sort(function (left, right) {
      if (left.date !== right.date) {
        return left.date < right.date ? 1 : -1;
      }

      var a = left.name.toLowerCase();
      var b = right.name.toLowerCase();

      if (a < b) {
        return -1;
      }

      return a > b ? 1 : 0;
    });
  }

  function listTypes() {
    var present = {};

    for (var i = 0; i < entries.length; i += 1) {
      present[entries[i].type] = true;
    }

    var types = [];

    for (var k = 0; k < knownTypeOrder.length; k += 1) {
      if (present[knownTypeOrder[k]]) {
        types.push(knownTypeOrder[k]);
        delete present[knownTypeOrder[k]];
      }
    }

    var remaining = Object.keys(present).sort();

    for (var r = 0; r < remaining.length; r += 1) {
      types.push(remaining[r]);
    }

    return types;
  }

  function filteredEntries() {
    var needle = query.trim().toLowerCase();

    return entries.filter(function (entry) {
      if (activeFilter !== "all" && entry.type !== activeFilter) {
        return false;
      }

      if (activeStatus !== "all" && STATUS_CLASS[entry.status] !== activeStatus) {
        return false;
      }

      if (!needle) {
        return true;
      }

      return (
        entry.name.toLowerCase().indexOf(needle) !== -1 ||
        entry.reason.toLowerCase().indexOf(needle) !== -1 ||
        entry.status.toLowerCase().indexOf(needle) !== -1 ||
        typeLabel(entry.type).toLowerCase().indexOf(needle) !== -1
      );
    });
  }

  function hideStates() {
    loading.hidden = true;
    empty.hidden = true;
    error.hidden = true;
    noResults.hidden = true;
    toolbar.hidden = true;
    listNode.hidden = true;
    if (countNode) {
      countNode.textContent = "";
    }
  }

  function buildCard(entry) {
    var item = document.createElement("li");
    item.className = "blacklist-card";

    var top = document.createElement("div");
    top.className = "blacklist-card-top";

    var badges = document.createElement("div");
    badges.className = "blacklist-badges";

    var tag = document.createElement("span");
    tag.className = "blacklist-tag blacklist-tag-" + entry.type;

    if (entry.type !== "user" && entry.type !== "company") {
      tag.className += " blacklist-tag-type";
    }

    tag.textContent = typeLabel(entry.type);

    var state = document.createElement("span");
    state.className = "blacklist-status blacklist-status-" + STATUS_CLASS[entry.status];
    state.textContent = entry.status;

    var date = document.createElement("time");
    date.className = "blacklist-date";
    date.setAttribute("datetime", entry.date);
    date.textContent = formatDate(entry.date);

    badges.appendChild(tag);
    badges.appendChild(state);
    top.appendChild(badges);
    top.appendChild(date);

    var name = document.createElement("h3");
    name.className = "blacklist-name";
    name.textContent = entry.name;

    var label = document.createElement("p");
    label.className = "blacklist-reason-label";
    label.textContent = "Reason";

    var reason = document.createElement("p");
    reason.className = "blacklist-reason";
    reason.textContent = entry.reason;

    var appeal = document.createElement("button");
    appeal.type = "button";
    appeal.className = "btn btn-secondary blacklist-appeal-btn";
    appeal.setAttribute("data-appeal-prefill", "");
    appeal.setAttribute("data-appeal-prefill-type", entry.type);
    appeal.setAttribute("data-appeal-prefill-name", entry.name);
    appeal.setAttribute("aria-label", "Appeal the listing for " + entry.name);
    appeal.textContent = "Appeal this listing";

    item.appendChild(top);
    item.appendChild(name);
    item.appendChild(label);
    item.appendChild(reason);
    item.appendChild(appeal);

    return item;
  }

  function rebuildTypeFilters(types) {
    if (!filterGroup) {
      return;
    }

    filterGroup.textContent = "";

    var allButton = document.createElement("button");
    allButton.type = "button";
    allButton.className = "emoji-chip";
    allButton.setAttribute("data-blacklist-filter", "all");
    allButton.textContent = "All types";
    filterGroup.appendChild(allButton);

    for (var i = 0; i < types.length; i += 1) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "emoji-chip";
      button.setAttribute("data-blacklist-filter", types[i]);
      button.textContent = typePluralLabel(types[i]);
      filterGroup.appendChild(button);
    }

    if (activeFilter !== "all" && types.indexOf(activeFilter) === -1) {
      activeFilter = "all";
    }

    syncFilterButtons();
  }

  function syncFilterButtons() {
    if (!filterGroup) {
      return;
    }

    var buttons = filterGroup.querySelectorAll("[data-blacklist-filter]");

    for (var i = 0; i < buttons.length; i += 1) {
      var active = buttons[i].getAttribute("data-blacklist-filter") === activeFilter;
      buttons[i].classList.toggle("is-active", active);
      buttons[i].setAttribute("aria-pressed", active ? "true" : "false");
    }
  }

  function announceTypes(types) {
    var payload = [];

    for (var i = 0; i < types.length; i += 1) {
      payload.push({ type: types[i], label: typeLabel(types[i]) });
    }

    window.REDFCU_BLACKLIST_TYPES = payload;

    var event;

    if (typeof window.CustomEvent === "function") {
      event = new window.CustomEvent("redfcu:blacklist-loaded", {
        detail: { types: payload }
      });
    } else if (document.createEvent) {
      event = document.createEvent("CustomEvent");
      event.initCustomEvent("redfcu:blacklist-loaded", false, false, { types: payload });
    }

    if (event) {
      document.dispatchEvent(event);
    }
  }

  function render() {
    var total = entries.length;
    var visible = sortEntries(filteredEntries());

    hideStates();
    listNode.textContent = "";

    if (total === 0) {
      empty.hidden = false;
      return;
    }

    toolbar.hidden = false;
    countNode.textContent =
      "Showing " +
      visible.length +
      " of " +
      total +
      (total === 1 ? " listing" : " listings");

    if (visible.length === 0) {
      noResults.hidden = false;
      return;
    }

    for (var i = 0; i < visible.length; i += 1) {
      listNode.appendChild(buildCard(visible[i]));
    }

    listNode.hidden = false;
  }

  function showError() {
    hideStates();

    if (errorText) {
      errorText.textContent =
        window.location.protocol === "file:"
          ? "Browsers block reading " +
            DATA_PATH +
            " from a page opened straight from disk (file://). Open the published site or serve the folder over HTTP to see the current list."
          : "The list could not be loaded from " +
            DATA_PATH +
            ". Check your connection and try again.";
    }

    error.hidden = false;
  }

  function load() {
    hideStates();
    loading.hidden = false;

    if (typeof window.fetch !== "function") {
      showError();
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
        entries = sortEntries(sanitiseEntries(data));
        var types = listTypes();
        rebuildTypeFilters(types);
        render();
        announceTypes(types);
      })
      .catch(function () {
        entries = [];
        showError();
      });
  }

  function setFilter(next) {
    var value = next === "all" ? "all" : normaliseType(next);
    activeFilter = value || "all";
    syncFilterButtons();
  }

  function setStatusFilter(next) {
    activeStatus = next;

    for (var i = 0; i < statusButtons.length; i += 1) {
      var active =
        statusButtons[i].getAttribute("data-blacklist-status-filter") === next;
      statusButtons[i].classList.toggle("is-active", active);
      statusButtons[i].setAttribute("aria-pressed", active ? "true" : "false");
    }
  }

  if (search) {
    search.addEventListener("input", function () {
      query = search.value;
      render();
    });
  }

  if (filterGroup) {
    filterGroup.addEventListener("click", function (event) {
      var target = event.target.closest
        ? event.target.closest("[data-blacklist-filter]")
        : null;

      if (!target) {
        return;
      }

      setFilter(target.getAttribute("data-blacklist-filter"));
      render();
    });
  }

  for (var s = 0; s < statusButtons.length; s += 1) {
    statusButtons[s].addEventListener("click", function (event) {
      setStatusFilter(
        event.currentTarget.getAttribute("data-blacklist-status-filter")
      );
      render();
    });
  }

  if (resetButton) {
    resetButton.addEventListener("click", function () {
      if (search) {
        search.value = "";
      }

      query = "";
      setFilter("all");
      setStatusFilter("all");
      render();

      if (search) {
        search.focus();
      }
    });
  }

  if (retry) {
    retry.addEventListener("click", load);
  }

  load();
})();
