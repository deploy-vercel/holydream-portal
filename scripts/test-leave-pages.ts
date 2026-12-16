/**
 * Signed-in page checks for the leave screens, using throwaway accounts (removed afterwards).
 * Needs the app running on http://localhost:3000 (`npm run dev`, or `npm run build && npm start`).
 *
 *   npm run test:leave-pages
 */
import "./_load-env";
import { pool } from "../src/db/client";
import { leavePagesTest } from "./_leave-http";
import { createLeaveWorld } from "./_leave-fixtures";

async function main() {
  const world = await createLeaveWorld();
  try {
    await leavePagesTest(world);
  } finally {
    await world.cleanup();
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
