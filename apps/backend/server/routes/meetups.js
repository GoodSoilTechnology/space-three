import { query } from "../db/query.js";
import { Router } from "express";
import { env } from "cloudflare:workers";
import { validateMeetup } from "../validate.js";

const router = Router();
const MAX_LIMIT = 100;

function isValidInteger(value, min, max) {
  return (
    typeof value === "string" &&
    /^\d+$/.test(value) &&
    Number.isSafeInteger(Number(value)) &&
    Number(value) >= min &&
    Number(value) <= max
  );
}

router.get("/", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const values = q ? [`%${q}%`] : [];
  const where = q
    ? "WHERE m.title ILIKE $1 OR m.description ILIKE $1"
    : "";

  const { limit, offset } = req.query;
  let pagination = "";

  if (limit !== undefined) {
    if (!isValidInteger(limit, 1, MAX_LIMIT)) {
      return res.status(400).json({
        message: "Limit must be an integer between 1 and 100."
      });
    }

    if (
      offset !== undefined &&
      !isValidInteger(offset, 0, Number.MAX_SAFE_INTEGER)
    ) {
      return res.status(400).json({
        message: "Offset must be a nonnegative integer."
      });
    }

    values.push(Number(limit));
    pagination = `LIMIT $${values.length}`;

    values.push(Number(offset ?? 0));
    pagination += ` OFFSET $${values.length}`;
  } else if (offset !== undefined) {
    return res.status(400).json({
      message: "Offset requires a limit."
    });
  }

  const results = await query(`
    SELECT m.*, c.name AS category
    FROM space_three.meetups m
    JOIN space_three.categories c ON m.category_id = c.id
    ${where}
    ORDER BY m.meetup_date, m.id
    ${pagination}
  `, values);

  res.json(results);
});

router.post("/", async (req, res) => {
  if (env.LOCAL_CREATE !== "true") {
    return res.status(403).json({ message: "This demo is read-only." });
  }
  // Wrangler may rewrite Host when Vite proxies a browser request.
  const localOrigins = [
    "http://localhost:5173", "http://127.0.0.1:5173",
    "http://localhost:8787", "http://127.0.0.1:8787",
  ];
  if (!req.is("application/json") || !["localhost", "127.0.0.1"].includes(req.hostname)
      || (req.headers.origin && !localOrigins.includes(req.headers.origin))) {
    return res.status(403).json({ message: "Use the local meetup form." });
  }

  const message = validateMeetup(req.body);
  if (message) return res.status(400).json({ message });

  const { title, description, location, meetup_date, capacity, category_id } = req.body;
  const [category] = await query("SELECT id FROM space_three.categories WHERE id = $1", [category_id]);
  if (!category) return res.status(400).json({ message: "Choose a valid category." });

  const [meetup] = await query(`
    INSERT INTO space_three.meetups (title, description, location, meetup_date, capacity, category_id)
    VALUES ($1, $2, $3, $4, $5, $6) RETURNING *
  `, [title.trim(), description.trim(), location.trim(), meetup_date, capacity, category_id]);
  res.status(201).json(meetup);
});

export default router;
