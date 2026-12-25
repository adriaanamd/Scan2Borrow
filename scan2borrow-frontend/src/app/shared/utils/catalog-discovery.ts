import { resolveMediaUrl } from '../../core/utils/media';
import {
  ActiveHoldSummary,
  BookTitleSummary,
  CatalogFacetOption,
  CatalogFacets,
  CatalogSortKey,
  CatalogViewMode,
  NormalizedBook,
} from '../../features/student/models/student.models';

export const CATALOG_STATUS_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'Available', label: 'Available now' },
  { value: 'Borrowed', label: 'Borrowed' },
  { value: 'Reserved', label: 'Reserved' },
];

export const CATALOG_SORT_OPTIONS: ReadonlyArray<{ value: CatalogSortKey; label: string }> = [
  { value: 'newest', label: 'Newest additions' },
  { value: 'title_asc', label: 'Title (A–Z)' },
  { value: 'author_asc', label: 'Author (A–Z)' },
  { value: 'available_desc', label: 'Most available' },
];

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'that',
  'this',
  'from',
  'into',
  'your',
  'about',
  'using',
  'guide',
  'book',
  'books',
  'edition',
  'introduction',
  'intro',
  'volume',
  'vol',
]);

export function parseKeywords(input: string | string[] | undefined): string[] {
  if (Array.isArray(input)) {
    return Array.from(
      new Set(
        input
          .map((item) => String(item ?? '').trim())
          .filter(Boolean),
      ),
    );
  }
  if (typeof input === 'string' && input.trim()) {
    return Array.from(
      new Set(
        input
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    );
  }
  return [];
}

export function buildLocationLabel(
  floor: string,
  section: string,
  shelf: string,
  row: string,
): string {
  const parts: string[] = [];
  if (floor) parts.push(`Floor ${floor}`);
  if (section) parts.push(section);
  if (shelf) parts.push(`Shelf ${shelf}`);
  if (row) parts.push(`Row ${row}`);
  return parts.join(' · ');
}

function toCount(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : fallback;
}

export function normalizeBook(raw: BookTitleSummary): NormalizedBook {
  const id = Number(raw.title_id ?? raw.id ?? 0);
  const availableQuantity = toCount(raw.available_quantity, raw.status === 'Available' ? 1 : 0);
  const borrowedQuantity = toCount(raw.borrowed_quantity, 0);
  const reservedQuantity = toCount(raw.reserved_quantity, 0);
  const lostQuantity = toCount(raw.lost_quantity, 0);
  const damagedQuantity = toCount(raw.damaged_quantity, 0);
  const rawQty = toCount(raw.quantity, 0);
  const quantity = Math.max(rawQty, availableQuantity + borrowedQuantity + reservedQuantity + lostQuantity + damagedQuantity);

  const floor = String(raw.floor_no ?? '').trim();
  const section = String(raw.section_name ?? '').trim();
  const shelf = String(raw.shelf_no ?? '').trim();
  const row = String(raw.row_no ?? '').trim();

  const status =
    raw.status?.trim() ||
    (availableQuantity > 0
      ? 'Available'
      : borrowedQuantity > 0
        ? 'Borrowed'
        : reservedQuantity > 0
          ? 'Reserved'
          : lostQuantity > 0
            ? 'Lost'
            : damagedQuantity > 0
              ? 'Damaged'
              : 'Unavailable');

  return {
    id,
    title: String(raw.title ?? 'Untitled').trim() || 'Untitled',
    author: String(raw.author ?? '').trim() || 'Unknown author',
    category: String(raw.category_name ?? raw.category ?? '').trim(),
    publisher: String(raw.publisher ?? '').trim(),
    publicationYear: String(raw.publication_year ?? '').trim(),
    isbn: String(raw.isbn ?? '').trim(),
    description: String(raw.description ?? '').trim(),
    coverUrl: resolveMediaUrl(raw.cover_file || raw.cover_image || ''),
    quantity,
    availableQuantity,
    reservedQuantity,
    borrowedQuantity,
    lostQuantity,
    damagedQuantity,
    floor,
    section,
    shelf,
    row,
    locationLabel: buildLocationLabel(floor, section, shelf, row),
    keywords: parseKeywords(raw.keywords),
    status,
    barcode: String(raw.barcode ?? '').trim(),
    alreadyBorrowed: Boolean(raw.already_borrowed),
    matchReason: String(raw.match_reason ?? '').trim(),
    raw,
  };
}

export function activeWaitlistIds(holds: ActiveHoldSummary[] | undefined): Set<number> {
  const active = new Set(['queued', 'offered', 'claimed']);
  const ids = new Set<number>();
  for (const hold of Array.isArray(holds) ? holds : []) {
    if (!active.has(String(hold?.status || '').toLowerCase())) continue;
    const id = Number(hold?.title_id ?? 0);
    if (Number.isInteger(id) && id > 0) ids.add(id);
  }
  return ids;
}

export function tokenizeText(input: string): string[] {
  return String(input || '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}+#]+/u)
    .filter((token) => (token.length >= 2 || token === 'c#') && !STOP_WORDS.has(token));
}

/**
 * Computes transparent, fact-based recommendation reason labels grounded strictly
 * in the backend's recency-weighted search profile algorithm and book metadata.
 */
export function explainRecommendation(
  book: NormalizedBook,
  recentSearches: string[],
  personalized: boolean,
): string {
  if (book.matchReason) return book.matchReason;
  if (!personalized || recentSearches.length === 0) {
    return 'New arrival · Available now';
  }

  const queryTerms = Array.from(
    new Set(recentSearches.slice(0, 10).flatMap((q) => tokenizeText(q))),
  );
  if (queryTerms.length === 0) {
    return 'Matched your recent searches';
  }

  const keywordLower = book.keywords.map((k) => k.toLowerCase());
  const categoryLower = book.category.toLowerCase();
  const titleLower = book.title.toLowerCase();
  const authorLower = book.author.toLowerCase();

  for (const term of queryTerms) {
    if (keywordLower.some((kw) => kw === term || kw.includes(term))) {
      return `Topic match: "${term}"`;
    }
  }
  for (const term of queryTerms) {
    if (categoryLower.includes(term)) {
      return `Matches category: ${book.category}`;
    }
  }
  for (const term of queryTerms) {
    if (titleLower.includes(term)) {
      return `Matches search: "${term}"`;
    }
  }
  for (const term of queryTerms) {
    if (authorLower.includes(term)) {
      return `Author match: ${book.author}`;
    }
  }

  return 'Based on your recent searches';
}

/**
 * Client-side content-based similarity ranker ("More like this") mirroring the
 * backend's field weights: author, category, keywords, and title/description tokens.
 */
export function findSimilarBooks(
  target: NormalizedBook,
  pool: NormalizedBook[],
  limit = 4,
): NormalizedBook[] {
  const targetKeywords = new Set(target.keywords.map((k) => k.toLowerCase()));
  const targetTokens = new Set(tokenizeText(`${target.title} ${target.description}`));
  const targetAuthor = target.author.toLowerCase();
  const targetCategory = target.category.toLowerCase();

  const seen = new Set<number>([target.id]);
  const ranked: Array<{ book: NormalizedBook; score: number }> = [];

  for (const candidate of pool) {
    if (!candidate.id || seen.has(candidate.id)) continue;
    seen.add(candidate.id);

    let score = 0;
    if (targetAuthor && targetAuthor !== 'unknown author' && candidate.author.toLowerCase() === targetAuthor) {
      score += 5;
    }
    if (targetCategory && candidate.category.toLowerCase() === targetCategory) {
      score += 4;
    }
    for (const kw of candidate.keywords) {
      if (targetKeywords.has(kw.toLowerCase())) {
        score += 3;
      }
    }

    const candTokens = new Set(tokenizeText(`${candidate.title} ${candidate.description}`));
    if (targetTokens.size > 0 && candTokens.size > 0) {
      let overlap = 0;
      for (const t of targetTokens) {
        if (candTokens.has(t)) overlap += 1;
      }
      if (overlap > 0) {
        const cosine = overlap / Math.sqrt(targetTokens.size * candTokens.size);
        score += cosine * 6;
      }
    }

    if (score > 0) {
      ranked.push({ book: candidate, score });
    }
  }

  ranked.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.book.availableQuantity - a.book.availableQuantity;
  });

  return ranked.slice(0, limit).map((entry) => entry.book);
}

export function buildFacets(
  books: NormalizedBook[],
  knownCategories: string[] = [],
  knownFloors: string[] = [],
): CatalogFacets {
  const categoryCounts = new Map<string, number>();
  const floorCounts = new Map<string, number>();
  const statusCounts = new Map<string, number>([
    ['Available', 0],
    ['Borrowed', 0],
    ['Reserved', 0],
  ]);

  for (const cat of knownCategories) {
    if (cat) categoryCounts.set(cat, categoryCounts.get(cat) ?? 0);
  }
  for (const floor of knownFloors) {
    if (floor) floorCounts.set(floor, floorCounts.get(floor) ?? 0);
  }

  for (const book of books) {
    if (book.category) {
      categoryCounts.set(book.category, (categoryCounts.get(book.category) ?? 0) + 1);
    }
    if (book.floor) {
      floorCounts.set(book.floor, (floorCounts.get(book.floor) ?? 0) + 1);
    }
    if (book.availableQuantity > 0) {
      statusCounts.set('Available', (statusCounts.get('Available') ?? 0) + 1);
    }
    if (book.borrowedQuantity > 0) {
      statusCounts.set('Borrowed', (statusCounts.get('Borrowed') ?? 0) + 1);
    }
    if (book.reservedQuantity > 0) {
      statusCounts.set('Reserved', (statusCounts.get('Reserved') ?? 0) + 1);
    }
  }

  const toSortedOptions = (map: Map<string, number>, prefix = ''): CatalogFacetOption[] =>
    Array.from(map.entries())
      .map(([value, count]) => ({ value, label: `${prefix}${value}`, count }))
      .sort((a, b) => (b.count !== a.count ? b.count - a.count : a.label.localeCompare(b.label)));

  return {
    categories: toSortedOptions(categoryCounts),
    floors: toSortedOptions(floorCounts, 'Floor '),
    statuses: CATALOG_STATUS_OPTIONS.map((opt) => ({
      value: opt.value,
      label: opt.label,
      count: statusCounts.get(opt.value) ?? 0,
    })),
  };
}

export function filterBooksClientSide(
  books: NormalizedBook[],
  filters: { category?: string; floor?: string; status?: string },
): NormalizedBook[] {
  const category = String(filters.category || '').trim().toLowerCase();
  const floor = String(filters.floor || '').trim().toLowerCase();
  const status = String(filters.status || '').trim();

  return books.filter((book) => {
    if (category && book.category.toLowerCase() !== category) return false;
    if (floor && book.floor.toLowerCase() !== floor) return false;
    if (status === 'Available' && book.availableQuantity <= 0) return false;
    if (status === 'Borrowed' && book.borrowedQuantity <= 0) return false;
    if (status === 'Reserved' && book.reservedQuantity <= 0) return false;
    return true;
  });
}

export function sortBooks(books: NormalizedBook[], sort: CatalogSortKey): NormalizedBook[] {
  const copy = [...books];
  switch (sort) {
    case 'title_asc':
      return copy.sort((a, b) => a.title.localeCompare(b.title));
    case 'author_asc':
      return copy.sort((a, b) => a.author.localeCompare(b.author));
    case 'available_desc':
      return copy.sort((a, b) =>
        b.availableQuantity !== a.availableQuantity
          ? b.availableQuantity - a.availableQuantity
          : a.title.localeCompare(b.title),
      );
    case 'newest':
    default:
      return copy;
  }
}

export function sortParamsForApi(sort: CatalogSortKey): { sort: string; dir: string } {
  switch (sort) {
    case 'title_asc':
      return { sort: 'title', dir: 'asc' };
    case 'author_asc':
      return { sort: 'author', dir: 'asc' };
    case 'available_desc':
      return { sort: 'created_at', dir: 'desc' };
    case 'newest':
    default:
      return { sort: 'created_at', dir: 'desc' };
  }
}

export function buildApaLikeCitation(book: NormalizedBook): string {
  const author = book.author !== 'Unknown author' ? `${book.author}.` : '';
  const year = book.publicationYear ? ` (${book.publicationYear}).` : ' (n.d.).';
  const publisher = book.publisher ? ` ${book.publisher}.` : '';
  const isbn = book.isbn ? ` ISBN: ${book.isbn}.` : '';
  return `${author}${year} ${book.title}.${publisher}${isbn}`.trim();
}

export function spinePaletteForBook(book: Pick<NormalizedBook, 'category' | 'title'>): {
  bg: string;
  accent: string;
} {
  const palettes = [
    { bg: 'linear-gradient(155deg, #102f52 0%, #075985 100%)', accent: '#d4a72c' },
    { bg: 'linear-gradient(155deg, #1b4332 0%, #2d6a4f 100%)', accent: '#d8b467' },
    { bg: 'linear-gradient(155deg, #3a2342 0%, #5b3256 100%)', accent: '#e0b86b' },
    { bg: 'linear-gradient(155deg, #1e293b 0%, #334155 100%)', accent: '#c9a227' },
    { bg: 'linear-gradient(155deg, #4a1f24 0%, #7c2d36 100%)', accent: '#dfb56a' },
    { bg: 'linear-gradient(155deg, #0f3a4a 0%, #1d5d73 100%)', accent: '#e2bd62' },
  ];
  const seed = `${book.category}|${book.title}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return palettes[hash % palettes.length];
}

const RECENT_KEY_PREFIX = 's2b.catalog.recent_searches.';
const VIEW_MODE_PREFIX = 's2b.catalog.view_mode.';
const MAX_RECENT = 8;

function safeStorage(): Storage | null {
  try {
    return typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null;
  } catch {
    return null;
  }
}

export function loadRecentSearches(role: 'student' | 'teacher'): string[] {
  const storage = safeStorage();
  if (!storage) return [];
  try {
    const parsed = JSON.parse(storage.getItem(RECENT_KEY_PREFIX + role) || '[]');
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, MAX_RECENT)
      : [];
  } catch {
    return [];
  }
}

export function saveRecentSearch(role: 'student' | 'teacher', term: string): string[] {
  const normalized = term.replace(/\s+/g, ' ').trim();
  if (!normalized) return loadRecentSearches(role);
  const existing = loadRecentSearches(role).filter(
    (item) => item.toLowerCase() !== normalized.toLowerCase(),
  );
  const next = [normalized, ...existing].slice(0, MAX_RECENT);
  try {
    safeStorage()?.setItem(RECENT_KEY_PREFIX + role, JSON.stringify(next));
  } catch {
    // ignore quota/private-mode storage errors
  }
  return next;
}

export function removeRecentSearch(role: 'student' | 'teacher', term: string): string[] {
  const next = loadRecentSearches(role).filter(
    (item) => item.toLowerCase() !== term.toLowerCase(),
  );
  try {
    safeStorage()?.setItem(RECENT_KEY_PREFIX + role, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function clearRecentSearches(role: 'student' | 'teacher'): void {
  try {
    safeStorage()?.removeItem(RECENT_KEY_PREFIX + role);
  } catch {
    // ignore
  }
}

export function loadViewMode(role: 'student' | 'teacher'): CatalogViewMode {
  const fallback: CatalogViewMode = role === 'teacher' ? 'list' : 'grid';
  try {
    const value = safeStorage()?.getItem(VIEW_MODE_PREFIX + role);
    return value === 'grid' || value === 'list' ? value : fallback;
  } catch {
    return fallback;
  }
}

export function saveViewMode(role: 'student' | 'teacher', mode: CatalogViewMode): void {
  try {
    safeStorage()?.setItem(VIEW_MODE_PREFIX + role, mode);
  } catch {
    // ignore
  }
}
