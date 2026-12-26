<?php

declare(strict_types=1);

namespace PHPMailer\PHPMailer;

use Exception as BaseException;

/**
 * Minimal static-analysis stub for optional PHPMailer dependency.
 * Loaded by PHPStan when the gitignored PHPMailer/ directory is absent (e.g. in CI).
 */
class Exception extends BaseException
{
}

class PHPMailer
{
    public const ENCRYPTION_STARTTLS = 'tls';
    public const ENCRYPTION_SMTPS = 'ssl';
    public const CHARSET_UTF8 = 'utf-8';
    public const ENCODING_BASE64 = 'base64';

    public string $Host = '';
    public int $Port = 25;
    public bool $SMTPAuth = false;
    public string $Username = '';
    public string $Password = '';
    public string $SMTPSecure = '';
    public string $CharSet = '';
    public string $Subject = '';
    public string $Body = '';
    public string $AltBody = '';
    public string $ErrorInfo = '';

    public function __construct(?bool $exceptions = null)
    {
    }

    public function isSMTP(): void
    {
    }

    public function isHTML(bool $isHtml = true): void
    {
    }

    public function setFrom(string $address, string $name = '', bool $auto = true): bool
    {
        return true;
    }

    public function addAddress(string $address, string $name = ''): bool
    {
        return true;
    }

    public function addEmbeddedImage(
        string $path,
        string $cid,
        string $name = '',
        string $encoding = self::ENCODING_BASE64,
        string $type = '',
        string $disposition = 'inline',
    ): bool {
        return true;
    }

    public function send(): bool
    {
        return true;
    }
}
