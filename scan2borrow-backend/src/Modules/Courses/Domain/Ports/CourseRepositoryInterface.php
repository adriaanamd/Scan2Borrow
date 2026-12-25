<?php

declare(strict_types=1);

namespace App\Modules\Courses\Domain\Ports;

use App\Modules\Courses\Domain\Course;


interface CourseRepositoryInterface
{
    /** @return list<Course> */
    public function all(): array;

    public function existsByName(string $name): bool;

    public function create(string $name): Course;
}
