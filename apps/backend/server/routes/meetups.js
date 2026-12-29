import { query } from "../db/query.js";
import { Router } from "express";
import { env } from "cloudflare:workers";
import { validateMeetup } from "../validate.js";

const router = Router();

router.get("/", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const values = q ? [`%${q}%`] : [];
  const where = q
    ? "WHERE m.title ILIKE $1 OR m.description ILIKE $1"
    : "";

  const results = await query(`
    SELECT m.*, c.name AS category
    FROM space_three.meetups m JOIN space_three.categories c ON m.category_id = c.id
    ${where}
    ORDER BY m.meetup_date, m.id
  `, values);
  res.json(results);
});

function requireLocalWrite(req, res, next) {
  if (env.LOCAL_CREATE !== "true") {
    return res.status(403).json({
      message: "This demo is read-only."
    });
  }

  // Wrangler may rewrite Host when Vite proxies a browser request.
  const localOrigins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:8787",
    "http://127.0.0.1:8787",
  ];

  if (
    !req.is("application/json") ||
    !["localhost", "127.0.0.1"].includes(req.hostname) ||
    (req.headers.origin && !localOrigins.includes(req.headers.origin))
  ) {
    return res.status(403).json({
      message: "Use the local meetup form."
    });
  }

  next();
}

router.post("/", requireLocalWrite, async (req, res) => {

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

router.put("/:id", requireLocalWrite, async (req, res) => {
  const id = Number(req.params.id);

  if (
    !/^\d+$/.test(req.params.id) ||
    !Number.isSafeInteger(id) ||
    id < 1 ||
    id > 2147483647
  ) {
    return res.status(400).json({
      message: "Invalid meetup ID."
    });
  }

  const message = validateMeetup(req.body);

  if (message) {
    return res.status(400).json({ message });
  }

  const {
    title,
    description,
    location,
    meetup_date,
    capacity,
    category_id
  } = req.body;

  const [category] = await query(
    "SELECT id FROM space_three.categories WHERE id = $1",
    [category_id]
  );

  if (!category) {
    return res.status(400).json({
      message: "Choose a valid category."
    });
  }

  const [meetup] = await query(`
    UPDATE space_three.meetups
    SET title = $1,
        description = $2,
        location = $3,
        meetup_date = $4,
        capacity = $5,
        category_id = $6
    WHERE id = $7
    RETURNING *
  `, [
    title.trim(),
    description.trim(),
    location.trim(),
    meetup_date,
    capacity,
    category_id,
    id
  ]);

  if (!meetup) {
    return res.status(404).json({
      message: "Meetup not found."
    });
  }

  res.status(200).json(meetup);
});

export default router;
