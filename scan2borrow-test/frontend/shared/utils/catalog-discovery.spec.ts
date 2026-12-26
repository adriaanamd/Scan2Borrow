import {
  activeWaitlistIds,
  buildApaLikeCitation,
  buildFacets,
  clearRecentSearches,
  explainRecommendation,
  filterBooksClientSide,
  findSimilarBooks,
  loadRecentSearches,
  normalizeBook,
  removeRecentSearch,
  saveRecentSearch,
  sortBooks,
} from '@app/shared/utils/catalog-discovery';

describe('catalog discovery & content-based recsys utilities', () => {
  beforeEach(() => {
    clearRecentSearches('student');
    clearRecentSearches('teacher');
  });

  it('normalizes backend book_titles payloads with location and keywords', () => {
    const book = normalizeBook({
      id: 42,
      title_id: 42,
      title: 'Clean Architecture',
      author: 'Robert C. Martin',
      category_name: 'Computer Science',
      cover_file: 'uploads/covers/clean.jpg',
      quantity: 4,
      available_quantity: 2,
      borrowed_quantity: 2,
      floor_no: '2',
      section_name: 'CS Wing',
      shelf_no: 'B4',
      row_no: '3',
      keywords: 'architecture, solid, design',
    });

    expect(book.id).toBe(42);
    expect(book.category).toBe('Computer Science');
    expect(book.coverUrl).toBe('/scan2borrow/uploads/covers/clean.jpg');
    expect(book.locationLabel).toBe('Floor 2 · CS Wing · Shelf B4 · Row 3');
    expect(book.keywords).toEqual(['architecture', 'solid', 'design']);
    expect(book.status).toBe('Available');
  });

  it('produces honest recommendation rationale for cold-start vs personalized profiles', () => {
    const book = normalizeBook({
      id: 1,
      title: 'Design Patterns',
      author: 'Erich Gamma',
      category_name: 'Software Engineering',
      keywords: 'oop, patterns',
      available_quantity: 1,
    });

    expect(explainRecommendation(book, [], false)).toBe('New arrival · Available now');
    expect(explainRecommendation(book, ['patterns'], true)).toBe('Topic match: "patterns"');
    expect(explainRecommendation(book, ['software'], true)).toBe('Matches category: Software Engineering');
    expect(explainRecommendation(book, ['gamma'], true)).toBe('Author match: Erich Gamma');
  });

  it('ranks similar books using weighted author, category, keyword, and token similarity', () => {
    const target = normalizeBook({
      id: 1,
      title: 'Clean Architecture',
      author: 'Robert Martin',
      category_name: 'Software',
      keywords: 'solid, architecture',
      description: 'Software structure and maintainable design principles',
      available_quantity: 2,
    });
    const sameAuthor = normalizeBook({
      id: 2,
      title: 'Clean Code',
      author: 'Robert Martin',
      category_name: 'Software',
      keywords: 'solid',
      description: 'Readable maintainable code craftsmanship',
      available_quantity: 1,
    });
    const unrelated = normalizeBook({
      id: 3,
      title: 'World History Atlas',
      author: 'Jane Doe',
      category_name: 'History',
      keywords: 'maps, empires',
      description: 'Ancient civilizations and trade routes',
      available_quantity: 3,
    });

    const similar = findSimilarBooks(target, [target, unrelated, sameAuthor], 4);
    expect(similar.map((b) => b.id)).toEqual([2]);
  });

  it('computes dynamic facets, filters client-side, and sorts catalog results', () => {
    const a = normalizeBook({ id: 1, title: 'Zebra Guide', author: 'Alpha', category_name: 'CS', floor_no: '1', available_quantity: 1, quantity: 2, borrowed_quantity: 1 });
    const b = normalizeBook({ id: 2, title: 'Alpha Book', author: 'Zeta', category_name: 'Math', floor_no: '2', available_quantity: 4, quantity: 4 });
    const c = normalizeBook({ id: 3, title: 'Beta Notes', author: 'Beta', category_name: 'CS', floor_no: '1', available_quantity: 0, quantity: 1, reserved_quantity: 1 });

    const facets = buildFacets([a, b, c]);
    expect(facets.categories[0]).toEqual({ value: 'CS', label: 'CS', count: 2 });
    expect(facets.floors.find((f) => f.value === '1')?.count).toBe(2);
    expect(facets.statuses.find((s) => s.value === 'Available')?.count).toBe(2);

    expect(filterBooksClientSide([a, b, c], { category: 'CS', status: 'Available' }).map((x) => x.id)).toEqual([1]);
    expect(filterBooksClientSide([a, b, c], { floor: '2' }).map((x) => x.id)).toEqual([2]);
    expect(sortBooks([a, b, c], 'title_asc').map((x) => x.id)).toEqual([2, 3, 1]);
    expect(sortBooks([a, b, c], 'available_desc').map((x) => x.id)).toEqual([2, 1, 3]);
  });

  it('tracks active waitlist holds, formats citations, and persists recent searches per role', () => {
    expect(
      Array.from(
        activeWaitlistIds([
          { title_id: 10, status: 'queued' },
          { title_id: 11, status: 'offered' },
          { title_id: 12, status: 'cancelled' },
        ]),
      ),
    ).toEqual([10, 11]);

    const cited = buildApaLikeCitation(
      normalizeBook({ id: 9, title: 'Refactoring', author: 'Martin Fowler', publisher: 'Addison-Wesley', publication_year: 2018, isbn: '978-0134757599' }),
    );
    expect(cited).toContain('Martin Fowler. (2018). Refactoring. Addison-Wesley. ISBN: 978-0134757599.');

    saveRecentSearch('student', 'algorithms');
    saveRecentSearch('student', 'clean code');
    saveRecentSearch('student', 'algorithms');
    expect(loadRecentSearches('student')).toEqual(['algorithms', 'clean code']);
    expect(loadRecentSearches('teacher')).toEqual([]);
    removeRecentSearch('student', 'algorithms');
    expect(loadRecentSearches('student')).toEqual(['clean code']);
  });
});
