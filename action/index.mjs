import { runAction } from '../src/action.mjs';

try {
  const code = await runAction();
  process.exit(code);
} catch (error) {
  console.error(error?.stack || error);
  process.exit(1);
}
