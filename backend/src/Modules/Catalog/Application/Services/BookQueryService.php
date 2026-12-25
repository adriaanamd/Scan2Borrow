<?php

declare(strict_types=1);

namespace App\Modules\Catalog\Application\Services;

use App\Modules\Catalog\Domain\BookSearchCriteria;
use App\Modules\Catalog\Domain\BookSearchResult;
use App\Modules\Catalog\Domain\Ports\BookRepositoryInterface;


final class BookQueryService
{
    public function __construct(
        private readonly BookRepositoryInterface $books,
    ) {
    }

    public function search(BookSearchCriteria $criteria): BookSearchResult
    {
        return $this->books->search($criteria);
    }

    /** @return array<string, mixed>|null */
    public function lookupCopyByBarcode(string $barcode): ?array
    {
        return $this->books->lookupCopyByBarcode($barcode);
    }
}
