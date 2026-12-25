<?php

declare(strict_types=1);

namespace App\Modules\Catalog\Domain\Ports;

use App\Modules\Catalog\Domain\BookSearchCriteria;
use App\Modules\Catalog\Domain\BookSearchResult;


interface BookRepositoryInterface
{
    public function search(BookSearchCriteria $criteria): BookSearchResult;

    /** @return array<string, mixed>|null */
    public function lookupCopyByBarcode(string $barcode): ?array;
}
