// Installs git hooks (simple-git-hooks) only when the folder is a git repository,
// so `pnpm install` still works in CI caches and fresh, uninitialised checkouts.
import { existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

if (existsSync('.git')) {
  execSync('pnpm exec simple-git-hooks', { stdio: 'inherit' });
} else {
  console.log('No .git folder: skipping git hook installation.');
}
