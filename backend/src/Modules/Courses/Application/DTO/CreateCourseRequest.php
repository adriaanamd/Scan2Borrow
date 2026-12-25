<?php

declare(strict_types=1);

namespace App\Modules\Courses\Application\DTO;

final readonly class CreateCourseRequest
{
    public function __construct(public string $name)
    {
    }
}
