import { pool, ensureSchema } from "../src/lib/db";

async function main() {
  await ensureSchema();
  await pool.query(`
    TRUNCATE TABLE
      chat_messages, chat_threads, reservation_options, reservations, stays,
      home_banners, notices, service_options, service_menus, staff, pets, customers, businesses,
      platform_admins
    RESTART IDENTITY CASCADE
  `);
  console.log("All tables truncated.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
