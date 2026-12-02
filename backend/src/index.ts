import { createApp } from "./app.js";
import { connectDb } from "./db.js";

const { db, close } = await connectDb();
try {
  const app = await createApp(db, true);
  app.addHook("onClose", () => close());
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.once(signal, () => void app.close().catch(error => {
      app.log.error(error);
      process.exitCode = 1;
    }));
  }
  await app.listen({ port: Number(process.env.API_PORT ?? 3000), host: "127.0.0.1" });
} catch (error) {
  await close();
  throw error;
}
