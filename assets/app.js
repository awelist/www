const state = {
  data: { categories: [], lists: [] },
  page: 1,
  perPage: 24,
  query: "",
  category: "All"
};

const STOP_WORDS = new Set([
  "awesome", "curated", "list", "lists", "tools", "resources",
  "and", "for", "the", "with", "systems", "platforms"
]);

const $ = (selector) => document.querySelector(selector);

document.addEventListener("DOMContentLoaded", async () => {
  try {
    const res = await fetch("/data/lists.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    state.data = prepareData(json);
  } catch (err) {
    $("#resultCount").textContent = "Unable to load directory data.";
    $("#listGrid").innerHTML = `<div class="empty">Could not load <code>/data/lists.json</code>. Please refresh and try again.</div>`;
    return;
  }

  readUrl();
  initControls();
  renderFeatured();
  render();
});

function prepareData(raw) {
  const lists = (raw.lists || []).map((item) => {
    const text = [
      item.title,
      item.description,
      item.category,
      ...(item.aliases || []),
      ...(item.signals || [])
    ].join(" ");
    return {
      ...item,
      _haystack: text.toLowerCase(),
      _tokens: tokenize(text)
    };
  });
  return {
    site: raw.site || {},
    categories: raw.categories || [],
    lists
  };
}

function tokenize(value) {
  return new Set(
    String(value)
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 2 && !STOP_WORDS.has(t))
  );
}

function readUrl() {
  const match = window.location.pathname.match(/\/(\d+)\/?$/);
  state.page = match ? Math.max(1, parseInt(match[1], 10)) : 1;

  const params = new URLSearchParams(window.location.search);
  state.query = (params.get("q") || "").toLowerCase();
  state.category = params.get("category") || "All";
  state.perPage = parseInt(params.get("perPage") || "24", 10);
}

function writeUrl() {
  const params = new URLSearchParams();
  if (state.query) params.set("q", state.query);
  if (state.category !== "All") params.set("category", state.category);
  if (state.perPage !== 24) params.set("perPage", String(state.perPage));
  const qs = params.toString();
  history.replaceState({}, "", `${window.location.pathname.replace(/\/\d+\/?$/, "/")}${qs ? `?${qs}` : ""}`);
}

function initControls() {
  $("#totalLists").textContent = state.data.lists.length.toLocaleString();
  $("#totalCategories").textContent = state.data.categories.length.toLocaleString();

  $("#category").innerHTML = ["All", ...state.data.categories.map((c) => c.name)]
    .map((name) => `<option value="${escapeAttr(name)}">${escapeHtml(name)}</option>`)
    .join("");

  $("#search").value = state.query;
  $("#category").value = state.category;
  $("#perPage").value = String(state.perPage);

  let searchTimer;
  $("#search").addEventListener("input", (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.query = e.target.value.trim().toLowerCase();
      state.page = 1;
      writeUrl();
      render();
    }, 120);
  });

  $("#category").addEventListener("change", (e) => {
    state.category = e.target.value;
    state.page = 1;
    writeUrl();
    render();
  });

  $("#perPage").addEventListener("change", (e) => {
    state.perPage = parseInt(e.target.value, 10);
    state.page = 1;
    writeUrl();
    render();
  });

  $("#categoryChips").addEventListener("click", (e) => {
    const button = e.target.closest(".category-chip");
    if (!button) return;
    state.category = button.dataset.category;
    state.page = 1;
    $("#category").value = state.category;
    writeUrl();
    render();
    $("#directory").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  $("#pagination").addEventListener("click", (e) => {
    const button = e.target.closest(".page-btn[data-page]");
    if (!button || button.disabled) return;
    const next = parseInt(button.dataset.page, 10);
    if (Number.isNaN(next) || next < 1) return;
    state.page = next;
    writeUrl();
    render();
    $("#directory").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  $("#listGrid").addEventListener("click", (e) => {
    if (!e.target.closest("#clearFilters")) return;
    state.query = "";
    state.category = "All";
    state.page = 1;
    $("#search").value = "";
    $("#category").value = "All";
    writeUrl();
    render();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
      e.preventDefault();
      $("#search").focus();
    }
  });

  window.addEventListener("popstate", () => {
    readUrl();
    $("#search").value = state.query;
    $("#category").value = state.category;
    $("#perPage").value = String(state.perPage);
    render();
  });
}

function renderFeatured() {
  const featured = state.data.lists.filter((item) => item.featured).slice(0, 6);
  $("#featuredList").innerHTML = featured.map((item) => `
    <a class="featured-tile" href="${escapeAttr(item.url)}" target="_blank" rel="noopener">
      <span class="material-symbols-rounded" aria-hidden="true">${escapeHtml(item.icon)}</span>
      <span><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.category)}</span></span>
    </a>
  `).join("");
}

function renderCategoryChips() {
  const chips = [{ name: "All", count: state.data.lists.length, icon: "apps" }, ...state.data.categories];
  $("#categoryChips").innerHTML = chips.map((cat) => `
    <button type="button" class="category-chip ${state.category === cat.name ? "active" : ""}" data-category="${escapeAttr(cat.name)}">
      <span class="material-symbols-rounded" aria-hidden="true">${escapeHtml(cat.icon || "category")}</span>
      ${escapeHtml(cat.name)}
      <span class="count">${cat.count}</span>
    </button>
  `).join("");
}

function getFiltered() {
  const q = state.query;
  return state.data.lists
    .filter((item) => {
      const categoryOk = state.category === "All" || item.category === state.category;
      return categoryOk && (!q || item._haystack.includes(q));
    })
    .sort((a, b) => a.title.localeCompare(b.title));
}

function render() {
  renderCategoryChips();

  const filtered = getFiltered();
  const totalPages = Math.max(1, Math.ceil(filtered.length / state.perPage));
  if (state.page > totalPages) state.page = totalPages;

  const start = (state.page - 1) * state.perPage;
  const visible = filtered.slice(start, start + state.perPage);

  $("#resultCount").innerHTML = `<strong>${filtered.length.toLocaleString()}</strong> lists found`;
  $("#pageInfo").textContent = `Page ${state.page.toLocaleString()} of ${totalPages.toLocaleString()}`;

  $("#listGrid").innerHTML = visible.length
    ? visible.map(card).join("")
    : `<div class="empty">No lists matched your current search or category. <button type="button" id="clearFilters" class="secondary-button">Clear filters</button></div>`;

  renderPagination(totalPages);
}

function card(item) {
  const related = getRelated(item).slice(0, 2);
  const signals = (item.signals || ["Curated", "Linked repo"]).slice(0, 4);

  return `
    <article class="list-card">
      <div class="card-top">
        <div><h3><a href="${escapeAttr(item.url)}" target="_blank" rel="noopener">${escapeHtml(item.title)}</a></h3></div>
        <div class="card-icon"><span class="material-symbols-rounded" aria-hidden="true">${escapeHtml(item.icon || "format_list_bulleted")}</span></div>
      </div>
      <p class="description">${escapeHtml(item.description)}</p>
      <div class="signals">
        ${signals.map((signal, index) => `<span class="signal ${index === 0 ? "primary" : ""}">${escapeHtml(signal)}</span>`).join("")}
      </div>
      ${related.length ? `
        <p class="related"><strong>Related:</strong> ${related.map((r) => `<a href="${escapeAttr(r.url)}" target="_blank" rel="noopener">${escapeHtml(cleanTitle(r.title))}</a>`).join(", ")}</p>
      ` : ""}
      <div class="card-footer">
        <span class="category-tag" title="${escapeAttr(item.category)}">${escapeHtml(item.category)}</span>
        <a class="open-link" href="${escapeAttr(item.url)}" target="_blank" rel="noopener">Open <span class="material-symbols-rounded" aria-hidden="true">open_in_new</span></a>
      </div>
    </article>
  `;
}

function getRelated(item) {
  const source = item._tokens;
  return state.data.lists
    .filter((other) => other.url !== item.url)
    .map((other) => {
      let overlap = 0;
      for (const t of source) {
        if (other._tokens.has(t)) overlap++;
      }
      const categoryBonus = other.category === item.category ? 2 : 0;
      return { title: other.title, url: other.url, score: overlap + categoryBonus };
    })
    .filter((other) => other.score >= 3)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
}

function cleanTitle(title) {
  return title.replace(/^Awesome\s+/i, "");
}

function renderPagination(totalPages) {
  const pages = pageNumbers(totalPages, state.page);
  let html = `<button class="page-btn" ${state.page === 1 ? "disabled" : ""} data-page="${state.page - 1}" aria-label="Previous page">&lsaquo;</button>`;
  html += pages.map((page) => page === "..."
    ? `<span class="page-ellipsis">&hellip;</span>`
    : `<button class="page-btn ${page === state.page ? "active" : ""}" data-page="${page}">${page}</button>`
  ).join("");
  html += `<button class="page-btn" ${state.page === totalPages ? "disabled" : ""} data-page="${state.page + 1}" aria-label="Next page">&rsaquo;</button>`;
  $("#pagination").innerHTML = html;
}

function pageNumbers(total, current) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, 2, total - 1, total, current - 1, current, current + 1]);
  const sorted = [...set].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const result = [];
  sorted.forEach((n, i) => {
    if (i && n - sorted[i - 1] > 1) result.push("...");
    result.push(n);
  });
  return result;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value);
}
