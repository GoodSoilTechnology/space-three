import { query } from "../db/query.js";
import { Router } from "express";
import { env } from "cloudflare:workers";
import { validateMeetup } from "../validate.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const sort = req.query.sort || "soonest";

    const sortOptions = {
      soonest: "m.meetup_date ASC, m.id ASC",
      latest: "m.meetup_date DESC, m.id ASC",
    };

    if (!Object.prototype.hasOwnProperty.call(sortOptions, sort)) {
      return res.status(400).json({
        error: "Invalid sort option. Use soonest or latest.",
      });
    }

    let sql = `
      SELECT
        m.*,
        c.name AS category
      FROM space_three.meetups m
      JOIN space_three.categories c
        ON c.id = m.category_id
    `;

    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const values = q ? [`%${q}%`] : [];

    if (q) {
      sql += " WHERE m.title ILIKE $1 OR m.description ILIKE $1";
    }

    sql += ` ORDER BY ${sortOptions[sort]}`;

    const results = await query(sql, values);

    res.json(results);
  } catch (error) {
    next(error);
  }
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
