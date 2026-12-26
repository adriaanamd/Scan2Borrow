-- ============================================================================
-- Scan2Borrow: per-account dark mode / theme preference
-- Persists each administrator, library aide, librarian, teacher, student, and
-- guest visitor's theme choice in the database. Safe to run more than once.
-- ============================================================================

USE `scan2borrow_2.0`;

SET @users_theme_exists := (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'users'
      AND COLUMN_NAME = 'theme_preference'
);
SET @users_theme_sql := IF(
    @users_theme_exists > 0,
    'SELECT 1',
    'ALTER TABLE `users` ADD COLUMN `theme_preference` ENUM(''light'',''dark'') NOT NULL DEFAULT ''light'' AFTER `status`'
);
PREPARE users_theme_statement FROM @users_theme_sql;
EXECUTE users_theme_statement;
DEALLOCATE PREPARE users_theme_statement;

SET @visitors_table_exists := (
    SELECT COUNT(*)
    FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'visitors'
);
SET @visitors_theme_exists := (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'visitors'
      AND COLUMN_NAME = 'theme_preference'
);
SET @visitors_theme_sql := IF(
    @visitors_table_exists = 0 OR @visitors_theme_exists > 0,
    'SELECT 1',
    'ALTER TABLE `visitors` ADD COLUMN `theme_preference` ENUM(''light'',''dark'') NOT NULL DEFAULT ''light'' AFTER `account_status`'
);
PREPARE visitors_theme_statement FROM @visitors_theme_sql;
EXECUTE visitors_theme_statement;
DEALLOCATE PREPARE visitors_theme_statement;
