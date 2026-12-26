<?php

declare(strict_types=1);

namespace Tests\Unit\Infrastructure;

use App\Shared\Infrastructure\Database\PdoTransactionManager;
use PDO;
use PHPUnit\Framework\TestCase;
use RuntimeException;

final class PdoTransactionManagerTest extends TestCase
{
    private PDO $pdo;

    protected function setUp(): void
    {
        $this->pdo = new PDO('sqlite::memory:');
        $this->pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $this->pdo->exec('CREATE TABLE items (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL)');
    }

    public function testCommitsAndReturnsValueOnSuccess(): void
    {
        $manager = new PdoTransactionManager($this->pdo);

        $id = $manager->transactional(function (): int {
            $this->pdo->exec("INSERT INTO items (name) VALUES ('saved')");

            return (int) $this->pdo->lastInsertId();
        });

        self::assertSame(1, $id);
        self::assertFalse($this->pdo->inTransaction());
        self::assertSame(1, $this->countItems());
    }

    public function testRollsBackAndRethrowsOnFailure(): void
    {
        $manager = new PdoTransactionManager($this->pdo);
        $caught = null;

        try {
            $manager->transactional(function (): void {
                $this->pdo->exec("INSERT INTO items (name) VALUES ('rolled-back')");
                throw new RuntimeException('boom');
            });
        } catch (RuntimeException $exception) {
            $caught = $exception;
        }

        self::assertInstanceOf(RuntimeException::class, $caught);
        self::assertSame('boom', $caught->getMessage());
        self::assertFalse($this->pdo->inTransaction());
        self::assertSame(0, $this->countItems());
    }

    public function testNestedTransactionalJoinsEnclosingTransaction(): void
    {
        $manager = new PdoTransactionManager($this->pdo);
        $caught = null;

        try {
            $manager->transactional(function () use ($manager): void {
                $manager->transactional(function (): void {
                    $this->pdo->exec("INSERT INTO items (name) VALUES ('inner')");
                });
                self::assertTrue($this->pdo->inTransaction());
                throw new RuntimeException('outer failure');
            });
        } catch (RuntimeException $exception) {
            $caught = $exception;
        }

        self::assertInstanceOf(RuntimeException::class, $caught);
        self::assertSame('outer failure', $caught->getMessage());
        self::assertFalse($this->pdo->inTransaction());
        self::assertSame(0, $this->countItems());
    }

    private function countItems(): int
    {
        $statement = $this->pdo->query('SELECT COUNT(*) FROM items');
        self::assertNotFalse($statement);

        return (int) $statement->fetchColumn();
    }
}
