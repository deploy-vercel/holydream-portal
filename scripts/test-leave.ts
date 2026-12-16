/**
 * Live test of the leave -> attendance sync against the real database.
 * Everything runs inside ONE transaction that is rolled back at the end, so no data is left behind.
 *
 *   npm run test:leave
 */
import "./_load-env";
import { pool } from "../src/db/client";
import { users } from "../src/db/schema";
import { todayIn } from "../src/lib/dates";
import { getSettingTx } from "../src/lib/settings";
import { studentLeaveTest } from "./_leave-student";
import { teacherAndRulesTest } from "./_leave-teacher";
import { inRolledBackTx } from "./_p2-helpers";

async function main() {
  await inRolledBackTx(async (tx) => {
    const today = todayIn(await getSettingTx(tx, "school.timezone"));
    const [admin] = await tx.select({ id: users.id }).from(users).limit(1);
    const student = await studentLeaveTest(tx, today, admin.id);
    await teacherAndRulesTest(tx, today, admin.id, student);
  });
  await pool.end();
}

main().catch(async (e) => {
  console.error(e);
  process.exitCode = 1;
  await pool.end();
});
