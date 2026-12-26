import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const frontendRoot = path.dirname(fileURLToPath(import.meta.url));
const testRoot = path.resolve(frontendRoot, '../scan2borrow-test/frontend');
const virtualImporter = path.join(frontendRoot, 'package.json');

export default defineConfig({
  plugins: [
    {
      name: 'scan2borrow-external-test-resolve',
      async resolveId(id, importer) {
        if (
          !importer ||
          id.startsWith('.') ||
          id.startsWith('/') ||
          id.startsWith('node:') ||
          id.startsWith('virtual:') ||
          id.startsWith('\0') ||
          path.isAbsolute(id)
        ) {
          return null;
        }
        const normalized = path.normalize(importer);
        if (!normalized.startsWith(testRoot)) {
          return null;
        }
        return this.resolve(id, virtualImporter, { skipSelf: true });
      },
    },
  ],
});
