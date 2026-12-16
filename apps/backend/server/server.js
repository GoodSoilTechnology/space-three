import express from "express";
import { httpServerHandler } from "cloudflare:node";
import { env } from "cloudflare:workers";
import { query } from "./db/query.js";
import meetups from "./routes/meetups.js";

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));

app.get("/api/health", async (req, res) => {
  await query("SELECT id FROM space_three.meetups LIMIT 1");
  res.json({ ok: true, canCreate: env.LOCAL_CREATE === "true" });
});

app.get("/api/categories", async (req, res) => {
  const results = await query("SELECT * FROM space_three.categories ORDER BY name");
  res.json(results);
});

app.use("/api/meetups", meetups);
app.use((req, res) => res.status(404).json({ message: "Page not found." }));
app.use((error, req, res, next) => {
  if (error.status === 400 || error.status === 413) {
    return res.status(error.status).json({ message: "Invalid request body." });
  }
  console.error(error);
  res.status(500).json({ message: "Could not complete this request." });
});

app.listen(3000);
export default httpServerHandler({ port: 3000 });
