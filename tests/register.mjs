// Запуск TypeScript-тестов встроенным раннером Node (без лишних зависимостей).
// Node 22.18+ сам убирает типы из .ts; этот хук лишь учит его алиасу `@/`
// из tsconfig и импортам без расширения, как их понимает Next.js.
import { register } from 'node:module';

register('./resolve-hook.mjs', import.meta.url);
