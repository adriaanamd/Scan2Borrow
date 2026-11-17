import { CopyPanelComponent } from "../../components/copy-panel/copy-panel.component.js";
import { StaffBookReportService } from "../../services/book-report.service.js";

export class InventoryPage {
  constructor() {
    this.api = "/scan2borrow/api/books";
    const csrfMeta = document.querySelector('meta[name="csrf"]');
    this.csrf = csrfMeta ? csrfMeta.content : "";
    this.state = {
      search: "",
      status: "",
      archived: false,
      sort: "created_at",
      dir: "desc",
      page: 1,
      per_page: 10,
      selected: new Set(),
    };
    this.$ = (id) => document.getElementById(id);
    this.tbody = this.$("inv-body");
    this.searchInput = this.$("inv-search");
    this.statusFilter = this.$("inv-status");
    this.viewToggle = this.$("inv-view");
    this.pager = this.$("inv-pager");
    this.countLabel = this.$("inv-count");
    this.selectAll = this.$("inv-select-all");
    this.bulkBar = this.$("inv-bulkbar");
    this.bulkCount = this.$("inv-bulkcount");
    this.offcanvasEl = this.$("bookDrawer");
    this.drawer = new bootstrap.Offcanvas(this.offcanvasEl);
    this.bookReportModalEl = this.$("bookReportModal");
    this.bookReportModal = this.bookReportModalEl ? new bootstrap.Modal(this.bookReportModalEl) : null;
    this.bookReportService = new StaffBookReportService({
      api: { get: (path, params) => this.apiGet(path, params) },
    });
    this.copyPanel = new CopyPanelComponent({
      modal: this.$("copyModal"),
      body: this.$("copy-body"),
      title: this.$("copy-title-name"),
      error: this.$("copy-error"),
      notice: this.$("copy-notice"),
      exportButton: this.$("copy-export-unprinted"),
      summary: this.$("copy-print-summary"),
      history: this.$("copy-print-history"),
      csrf: this.csrf,
      onChanged: () => this.load(),
    });
    this.form = this.$("book-form");
    this.coverFileInput = this.$("cover-file");
    this.coverPreview = this.$("cover-preview");
    this.coverPreviewWrap = this.$("cover-preview-wrap");
    this.coverObjectUrl = null;
    this.searchTimer = null;
    this.isLibraryAide = false;
    this.bindEvents();
    this.initialize();
  }

  async initialize() {
    try {
      const response = await fetch("/scan2borrow/api/auth/session", {
        headers: { Accept: "application/json" },
      });
      const payload = await response.json();
      this.isLibraryAide = payload.ok === true && payload.data?.access_profile === "library_aide";
    } catch {
      this.isLibraryAide = false;
    }
    this.updateSystemAdminControls();
    this.load();
  }

  escapeHtml(value) {
    return String(value == null ? "" : value).replace(
      /[&<>"']/g,
      (character) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[character],
    );
  }

  nonNegativeInteger(value) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? Math.floor(number) : 0;
  }

  toast(message, ok) {
    const host = this.$("toast-host");
    const element = document.createElement("div");
    element.className =
      "toast align-items-center text-white border-0 show mb-2 bg-" +
      (ok ? "success" : "danger");
    element.role = "alert";
    element.innerHTML =
      '<div class="d-flex"><div class="toast-body">' +
      this.escapeHtml(message) +
      '</div><button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button></div>';
    host.appendChild(element);
    const toast = new bootstrap.Toast(element, { delay: 3500 });
    toast.show();
    element.addEventListener("hidden.bs.toast", () => element.remove());
  }

  resolveCoverUrl(value) {
    return Scan2BorrowMedia.resolve(value);
  }

  showCoverPreview(url) {
    if (!this.coverPreview || !this.coverPreviewWrap) return;
    if (this.coverObjectUrl) {
      URL.revokeObjectURL(this.coverObjectUrl);
      this.coverObjectUrl = null;
    }
    if (url) {
      this.coverPreview.src = url;
      this.coverPreviewWrap.style.display = "block";
    } else {
      this.coverPreview.src = "";
      this.coverPreviewWrap.style.display = "none";
    }
  }

  previewSelectedCover(input) {
    if (!input || !input.files || !input.files[0]) {
      this.showCoverPreview("");
      return;
    }
    const file = input.files[0];
    if (!file.type || !file.type.startsWith("image/")) {
      this.showCoverPreview("");
      return;
    }
    if (this.coverObjectUrl) URL.revokeObjectURL(this.coverObjectUrl);
    this.coverObjectUrl = URL.createObjectURL(file);
    this.showCoverPreview(this.coverObjectUrl);
  }

  badge(status) {
    const map = {
      Available: "success",
      Borrowed: "danger",
      Reserved: "warning text-dark",
    };
    return (
      '<span class="badge bg-' +
      (map[status] || "secondary") +
      '">' +
      this.escapeHtml(status) +
      "</span>"
    );
  }

  apiGet(pathOrParams, maybeParams = null) {
    const path = typeof pathOrParams === "string" ? pathOrParams : this.api;
    const params = maybeParams || pathOrParams || {};
    const query = new URLSearchParams(params).toString();
    return fetch(path + (query ? "?" + query : ""), {
      headers: { "X-Requested-With": "fetch" },
    }).then((response) => response.json());
  }

  apiPost(action, data) {
    const body = new FormData();
    body.append("action", action);
    body.append("csrf", this.csrf);
    Object.keys(data).forEach((key) => {
      if (Array.isArray(data[key]))
        data[key].forEach((value) => body.append(key + "[]", value));
      else body.append(key, data[key]);
    });
    return fetch(this.api, { method: "POST", body }).then((response) =>
      response.json(),
    );
  }

  load() {
    this.apiGet({
      action: "list",
      search: this.state.search,
      status: this.state.status,
      archived: this.state.archived ? 1 : 0,
      sort: this.state.sort,
      dir: this.state.dir,
      page: this.state.page,
      per_page: this.state.per_page,
    })
      .then((response) => this.render(response))
      .catch((error) => {
        console.error("Load error:", error);
        this.toast(
          "Failed to load inventory. Check console for details.",
          false,
        );
      });
  }

  render(response) {
    if (!response.ok) {
      this.toast(response.message || "Error", false);
      return;
    }
    this.state.selected.clear();
    this.updateBulkBar();
    this.selectAll.checked = false;
    this.tbody.innerHTML = "";
    if (!response.data.length)
      this.tbody.innerHTML =
        '<tr><td colspan="13" class="text-center text-muted py-4">No books found.</td></tr>';
    response.data.forEach((book) => {
      const row = document.createElement("tr");
      const titleId = book.title_id || book.id;
      const actions = this.state.archived
        ? '<button class="btn btn-success btn-sm" data-act="restore" data-id="' +
          titleId +
          '">Restore</button> ' +
          (this.isLibraryAide ? "" : '<button class="btn btn-outline-danger btn-sm" data-act="delete" data-id="' + titleId + '">Delete</button>')
        : '<button class="btn btn-outline-primary btn-sm" data-act="edit" data-id="' +
          titleId +
          '">Edit</button> ' +
          '<button class="btn btn-outline-info btn-sm" data-act="report" data-id="' +
          this.escapeHtml(titleId) +
          '">View Report</button> ' +
          '<button class="btn btn-outline-secondary btn-sm" data-act="copies" data-id="' +
          titleId +
          '">Copies</button> ' +
          (this.isLibraryAide ? "" : '<button class="btn btn-outline-warning btn-sm" data-act="archive" data-id="' + titleId + '">Archive</button>');
      const cell = (content, className, style) => {
        const element = document.createElement("td");
        if (className) element.className = className;
        if (style) element.style.cssText = style;
        element.innerHTML = content;
        return element;
      };
      row.appendChild(
        cell(
          '<input type="checkbox" class="form-check-input row-check" value="' +
            titleId +
            '">',
          "",
          "width:38px;",
        ),
      );
      row.appendChild(
        cell(`<code>T-${this.escapeHtml(titleId)}</code>`, "", "min-width:110px;"),
      );
      row.appendChild(
        cell(
          "<strong>" +
            this.escapeHtml(book.title || "") +
            "</strong>" +
            (book.isbn
              ? '<br><span class="text-muted small">ISBN ' +
                this.escapeHtml(book.isbn) +
                "</span>"
              : ""),
          "",
          "min-width:220px;",
        ),
      );
      row.appendChild(
        cell(this.escapeHtml(book.author || ""), "", "min-width:160px;"),
      );
      const total = Number(book.quantity ?? 1);
      const available = Number(book.available_quantity ?? (book.status === "Available" ? 1 : 0));
      const reserved = Number(book.reserved_quantity ?? 0);
      const borrowed = Number(book.borrowed_quantity ?? (book.status === "Borrowed" ? 1 : 0));
      row.appendChild(cell(`<strong>${total}</strong><br><span class="text-muted small">${available} available · ${reserved} reserved · ${borrowed} borrowed</span>`, "", "min-width:190px;"));
      row.appendChild(
        cell(
          `<button type="button" class="btn btn-outline-secondary btn-sm" data-act="copies" data-id="${this.escapeHtml(titleId)}">View ${this.nonNegativeInteger(book.quantity)} copies</button>`,
          "",
          "min-width:140px;",
        ),
      );
      row.appendChild(
        cell(
          book.publisher
            ? this.escapeHtml(book.publisher)
            : '<span class="text-muted">&mdash;</span>',
          "",
          "min-width:140px;",
        ),
      );
      row.appendChild(
        cell(
          this.escapeHtml(book.description || "No description available"),
          "text-muted small",
          "min-width:220px;",
        ),
      );
      row.appendChild(
        cell(
          book.category_name
            ? this.escapeHtml(book.category_name)
            : '<span class="text-muted">&mdash;</span>',
          "",
          "min-width:120px;",
        ),
      );
      row.appendChild(cell(this.badge(book.status), "", "min-width:110px;"));
      row.appendChild(
        cell(
          (book.due_date
            ? "&#128197; Due " + this.escapeHtml(book.due_date)
            : '<span class="text-muted">&mdash;</span>') +
            (book.return_date
              ? "<br>&#8617;&#65039; Ret " + this.escapeHtml(book.return_date)
              : ""),
          "text-muted small",
          "min-width:140px;",
        ),
      );
      row.appendChild(
        cell(
          "&#128205; " +
            this.escapeHtml(book.floor_no || "") +
            (book.section_name
              ? " · " + this.escapeHtml(book.section_name)
              : "") +
            (book.shelf_no
              ? " · Shelf " + this.escapeHtml(book.shelf_no)
              : "") +
            (book.row_no ? " · Row " + this.escapeHtml(book.row_no) : ""),
          "text-muted small",
          "min-width:180px;",
        ),
      );
      row.appendChild(cell(actions, "text-nowrap", "min-width:120px;"));
      row.dataset.book = JSON.stringify(book);
      this.tbody.appendChild(row);
    });
    this.countLabel.textContent = response.total + " book(s)";
    this.renderPager(response.page, response.pages);
    this.renderSortIndicators();
  }

  updateSystemAdminControls() {
    document.querySelectorAll("[data-system-admin-only]").forEach((control) => {
      control.hidden = this.isLibraryAide;
    });
  }

  renderPager(page, pages) {
    this.pager.innerHTML = "";
    if (pages <= 1) return;
    const item = (label, target, disabled, active) => {
      const element = document.createElement("li");
      element.className =
        "page-item" + (disabled ? " disabled" : "") + (active ? " active" : "");
      element.innerHTML = '<a class="page-link" href="#">' + label + "</a>";
      if (!disabled && !active)
        element.addEventListener("click", (event) => {
          event.preventDefault();
          this.state.page = target;
          this.load();
        });
      this.pager.appendChild(element);
    };
    item("&laquo;", page - 1, page <= 1, false);
    for (let index = 1; index <= pages; index++)
      item(index, index, false, index === page);
    item("&raquo;", page + 1, page >= pages, false);
  }

  renderSortIndicators() {
    document.querySelectorAll("th[data-sort]").forEach((header) => {
      const arrow = header.querySelector(".sort-arrow");
      if (arrow)
        arrow.textContent =
          header.dataset.sort === this.state.sort
            ? this.state.dir === "asc"
              ? " \u25B2"
              : " \u25BC"
            : "";
    });
  }

  updateBulkBar() {
    const count = this.state.selected.size;
    this.bulkCount.textContent = count;
    this.bulkBar.style.display = count ? "flex" : "none";
    document.querySelectorAll("[data-bulk]").forEach((button) => {
      const action = button.getAttribute("data-bulk");
      const showInArchived = action === "restore" || action === "delete";
      button.style.display =
        this.isLibraryAide && (action === "archive" || action === "delete")
          ? "none"
          : this.state.archived === showInArchived ? "" : "none";
    });
  }

  doAction(action, ids, confirmation = null) {
    const execute = () => this.apiPost(action, { ids })
      .then((response) => {
        this.toast(response.message, response.ok);
        if (response.ok) this.load();
      })
      .catch(() => this.toast("Request failed.", false));

    if (!confirmation) return execute();
    return window.Scan2BorrowConfirmation.confirm({
      ...confirmation,
      onConfirm: execute,
    });
  }

  openDrawer(book) {
    this.form.reset();
    this.showCoverPreview("");
    this.$("book-id").value = book ? (book.title_id || book.id) : "";
    this.$("drawer-title").textContent = book ? "Edit Book" : "Add New Book";
    const seedFields = this.$("title-seed-fields");
    if (seedFields) {
      seedFields.style.display = book ? "none" : "";
      seedFields.querySelectorAll("input, button").forEach((field) => {
        field.disabled = Boolean(book);
      });
    }
    if (book) {
      [
        "quantity",
        "isbn",
        "title",
        "author",
        "publisher",
        "description",
        "category_name",
        "keywords",
        "floor_no",
        "section_name",
        "shelf_no",
        "row_no",
        "due_date",
        "return_date",
        "status",
      ].forEach((field) => {
        if (this.form.elements[field])
          this.form.elements[field].value = book[field] || "";
      });
      if (book.cover_file || book.cover_image)
        this.showCoverPreview(
          this.resolveCoverUrl(book.cover_file || book.cover_image),
        );
    }
    this.drawer.show();
  }

  bookReportUrl(titleId) {
    return "/scan2borrow/staff/circulation?title_id=" + encodeURIComponent(String(titleId));
  }

  async openBookReport(titleId) {
    const loading = this.$("book-report-loading");
    const error = this.$("book-report-error");
    const content = this.$("book-report-content");
    const viewMore = this.$("book-report-view-more");
    if (loading) loading.hidden = false;
    if (error) {
      error.classList.add("d-none");
      error.textContent = "";
    }
    if (content) content.hidden = true;
    if (viewMore) viewMore.href = "#";
    this.bookReportModal?.show();

    try {
      const response = await this.bookReportService.load(titleId);
      this.renderBookReport(response?.data?.report || response?.report || null);
    } catch (reportError) {
      if (loading) loading.hidden = true;
      if (error) {
        error.textContent = reportError?.message || "Unable to load book report.";
        error.classList.remove("d-none");
      }
    }
  }

  renderBookReport(report) {
    const loading = this.$("book-report-loading");
    const error = this.$("book-report-error");
    const content = this.$("book-report-content");
    if (!report || !content) throw new Error("Book report could not be loaded.");
    if (loading) loading.hidden = true;
    if (error) {
      error.classList.add("d-none");
      error.textContent = "";
    }
    content.hidden = false;
    const book = report.book || {};
    const summary = report.summary || {};
    const setText = (id, value) => {
      const node = this.$(id);
      if (node) node.textContent = String(value ?? "");
    };
    setText("book-report-title", book.title || "Untitled book");
    setText("book-report-author", book.author || "Author not provided");
    setText("book-report-category", book.category_name || "Uncategorized");
    setText("book-report-catalog", book.title_id ? `Catalog ID: T-${book.title_id}` : "");
    setText("book-report-total", summary.total_copies ?? 0);
    setText("book-report-available", summary.available_copies ?? 0);
    setText("book-report-borrowed", summary.borrowed_copies ?? 0);
    setText("book-report-reserved", summary.reserved_copies ?? 0);

    const cover = this.$("book-report-cover");
    const coverUrl = this.resolveCoverUrl(book.cover || "");
    if (cover) {
      cover.hidden = !coverUrl;
      cover.src = coverUrl;
      cover.alt = book.title ? `${book.title} cover` : "Book cover";
    }

    const activity = this.$("book-report-activity");
    const rows = Array.isArray(report.recent_activity) ? report.recent_activity : [];
    if (activity) {
      activity.innerHTML = rows.length
        ? rows.map((row) => {
          const returned = row.return_date ? `Returned: ${row.return_date}` : row.due_date ? `Due: ${row.due_date}` : "No due date";
          return `<div class="list-group-item"><div class="d-flex justify-content-between gap-2"><strong>${this.escapeHtml(row.borrower || "Unknown borrower")}</strong><span>${this.escapeHtml(row.status || "Recorded")}</span></div><small class="text-muted">${this.escapeHtml(row.copy_barcode || "Copy not provided")} · Borrowed: ${this.escapeHtml(row.borrow_date || "Date not provided")} · ${this.escapeHtml(returned)}</small></div>`;
        }).join("")
        : '<p class="text-muted mb-0">No circulation activity recorded.</p>';
    }
    const viewMore = this.$("book-report-view-more");
    if (viewMore && book.title_id) viewMore.href = this.bookReportUrl(book.title_id);
  }

  bindEvents() {
    if (this.coverFileInput)
      this.coverFileInput.addEventListener("change", () =>
        this.previewSelectedCover(this.coverFileInput),
      );
    this.searchInput.addEventListener("input", () => {
      clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(() => {
        this.state.search = this.searchInput.value.trim();
        this.state.page = 1;
        this.load();
      }, 300);
    });
    this.statusFilter.addEventListener("change", () => {
      this.state.status = this.statusFilter.value;
      this.state.page = 1;
      this.load();
    });
    this.viewToggle.addEventListener("change", () => {
      this.state.archived = this.viewToggle.checked;
      this.state.page = 1;
      this.load();
    });
    document.querySelectorAll("th[data-sort]").forEach((header) => {
      header.style.cursor = "pointer";
      header.addEventListener("click", () => {
        const column = header.dataset.sort;
        if (this.state.sort === column)
          this.state.dir = this.state.dir === "asc" ? "desc" : "asc";
        else {
          this.state.sort = column;
          this.state.dir = "asc";
        }
        this.load();
      });
    });
    this.selectAll.addEventListener("change", () => {
      document.querySelectorAll(".row-check").forEach((checkbox) => {
        checkbox.checked = this.selectAll.checked;
        if (checkbox.checked) this.state.selected.add(checkbox.value);
        else this.state.selected.delete(checkbox.value);
      });
      this.updateBulkBar();
    });
    this.tbody.addEventListener("change", (event) => {
      if (event.target.classList.contains("row-check")) {
        if (event.target.checked) this.state.selected.add(event.target.value);
        else this.state.selected.delete(event.target.value);
        this.updateBulkBar();
      }
    });
    this.tbody.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-act]");
      if (!button) return;
      const id = button.dataset.id;
      const action = button.dataset.act;
      if (action === "report")
        this.openBookReport(id);
      else if (action === "edit")
        this.openDrawer(JSON.parse(button.closest("tr").dataset.book));
      else if (action === "copies")
        this.copyPanel.open(id, JSON.parse(button.closest("tr").dataset.book).title);
      else if (action === "archive")
        this.doAction("archive", [id], {
          title: "Archive book",
          message: "Archive this book?",
          confirmLabel: "Archive",
          confirmClass: "btn-warning",
        });
      else if (action === "restore") this.doAction("restore", [id]);
      else if (action === "delete")
        this.doAction(
          "delete",
          [id],
          {
            title: "Delete archived book",
            message: "Permanently delete this archived book? This cannot be undone.",
            confirmLabel: "Delete permanently",
            confirmClass: "btn-danger",
          },
        );
    });
    document.querySelectorAll("[data-bulk]").forEach((button) =>
      button.addEventListener("click", () => {
        const ids = Array.from(this.state.selected);
        if (!ids.length) return;
        const action = button.getAttribute("data-bulk");
        const confirmation =
          action === "delete"
            ? {
                title: "Delete selected books",
                message: "Permanently delete " + ids.length + " book(s)?",
                confirmLabel: "Delete permanently",
                confirmClass: "btn-danger",
              }
            : action === "archive"
              ? {
                  title: "Archive selected books",
                  message: "Archive " + ids.length + " book(s)?",
                  confirmLabel: "Archive",
                  confirmClass: "btn-warning",
                }
              : null;
        this.doAction(action, ids, confirmation);
      }),
    );
    this.$("btn-add").addEventListener("click", () => this.openDrawer(null));
    this.form.addEventListener("submit", (event) => this.submitForm(event));
  }

  submitForm(event) {
    event.preventDefault();
    const id = this.$("book-id").value;
    const data = new FormData(this.form);
    data.append("action", id ? "update_title" : "create_title");
    data.append("csrf", this.csrf);
    if (id) data.append("title_id", id);
    fetch(this.api, { method: "POST", body: data })
      .then((response) =>
        response.text().then((text) => {
          let payload = null;
          try {
            payload = text ? JSON.parse(text) : null;
          } catch (error) {
            payload = null;
          }
          if (!response.ok)
            throw new Error(
              (payload && payload.message) || text || "Save failed.",
            );
          if (!payload || typeof payload !== "object")
            throw new Error(text || "Save failed.");
          return payload;
        }),
      )
      .then((response) => {
        this.toast(response.message, response.ok);
        if (response.ok) {
          this.drawer.hide();
          this.load();
        }
      })
      .catch((error) => this.toast(error.message || "Save failed.", false));
  }
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("bookDrawer")) new InventoryPage();
  });
}
