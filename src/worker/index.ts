import { Hono } from "hono";
import {
  exchangeCodeForSessionToken,
  getOAuthRedirectUrl,
  authMiddleware,
  deleteSession,
  MOCHA_SESSION_TOKEN_COOKIE_NAME,
} from "@getmocha/users-service/backend";
import { getCookie, setCookie } from "hono/cookie";
import { CreateActivitySchema, UpdateActivitySchema } from "@/shared/types";

const app = new Hono<{ Bindings: Env }>();

// OAuth endpoints
app.get("/api/oauth/google/redirect_url", async (c) => {
  const redirectUrl = await getOAuthRedirectUrl("google", {
    apiUrl: c.env.MOCHA_USERS_SERVICE_API_URL,
    apiKey: c.env.MOCHA_USERS_SERVICE_API_KEY,
  });

  return c.json({ redirectUrl }, 200);
});

app.post("/api/sessions", async (c) => {
  const body = await c.req.json();

  if (!body.code) {
    return c.json({ error: "No authorization code provided" }, 400);
  }

  const sessionToken = await exchangeCodeForSessionToken(body.code, {
    apiUrl: c.env.MOCHA_USERS_SERVICE_API_URL,
    apiKey: c.env.MOCHA_USERS_SERVICE_API_KEY,
  });

  setCookie(c, MOCHA_SESSION_TOKEN_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    path: "/",
    sameSite: "none",
    secure: true,
    maxAge: 60 * 24 * 60 * 60, // 60 days
  });

  return c.json({ success: true }, 200);
});

app.get("/api/users/me", authMiddleware, async (c) => {
  return c.json(c.get("user"));
});

app.get("/api/logout", async (c) => {
  const sessionToken = getCookie(c, MOCHA_SESSION_TOKEN_COOKIE_NAME);

  if (typeof sessionToken === "string") {
    await deleteSession(sessionToken, {
      apiUrl: c.env.MOCHA_USERS_SERVICE_API_URL,
      apiKey: c.env.MOCHA_USERS_SERVICE_API_KEY,
    });
  }

  setCookie(c, MOCHA_SESSION_TOKEN_COOKIE_NAME, "", {
    httpOnly: true,
    path: "/",
    sameSite: "none",
    secure: true,
    maxAge: 0,
  });

  return c.json({ success: true }, 200);
});

// Activity endpoints
app.get("/api/activities", authMiddleware, async (c) => {
  const user = c.get("user");
  const date = c.req.query("date");

  let query = "SELECT * FROM activities WHERE user_id = ?";
  const params: string[] = [user.id];

  if (date) {
    query += " AND date = ?";
    params.push(date);
  }

  query += " ORDER BY date DESC, created_at DESC";

  const { results } = await c.env.DB.prepare(query).bind(...params).all();

  return c.json(results);
});

app.post("/api/activities", authMiddleware, async (c) => {
  const user = c.get("user");
  const body = await c.req.json();

  const validation = CreateActivitySchema.safeParse(body);
  if (!validation.success) {
    return c.json({ error: validation.error.errors }, 400);
  }

  const data = validation.data;

  // Check if total minutes for the day would exceed 1440
  const { results: existingActivities } = await c.env.DB.prepare(
    "SELECT SUM(duration_minutes) as total FROM activities WHERE user_id = ? AND date = ?"
  )
    .bind(user.id, data.date)
    .all();

  const currentTotal = (existingActivities[0] as any)?.total || 0;
  if (currentTotal + data.duration_minutes > 1440) {
    return c.json(
      {
        error: `Cannot add activity. Total minutes for ${data.date} would exceed 1440 minutes (24 hours). Current total: ${currentTotal} minutes.`,
      },
      400
    );
  }

  const result = await c.env.DB.prepare(
    `INSERT INTO activities (user_id, activity_name, duration_minutes, category, date, notes)
     VALUES (?, ?, ?, ?, ?, ?)
     RETURNING *`
  )
    .bind(
      user.id,
      data.activity_name,
      data.duration_minutes,
      data.category || null,
      data.date,
      data.notes || null
    )
    .first();

  return c.json(result, 201);
});

app.put("/api/activities/:id", authMiddleware, async (c) => {
  const user = c.get("user");
  const id = c.req.param("id");
  const body = await c.req.json();

  const validation = UpdateActivitySchema.safeParse(body);
  if (!validation.success) {
    return c.json({ error: validation.error.errors }, 400);
  }

  // First check if activity exists and belongs to user
  const existing = await c.env.DB.prepare(
    "SELECT * FROM activities WHERE id = ? AND user_id = ?"
  )
    .bind(id, user.id)
    .first();

  if (!existing) {
    return c.json({ error: "Activity not found" }, 404);
  }

  const data = validation.data;

  // If updating duration, check daily limit
  if (data.duration_minutes !== undefined) {
    const { results: dayActivities } = await c.env.DB.prepare(
      "SELECT SUM(duration_minutes) as total FROM activities WHERE user_id = ? AND date = ? AND id != ?"
    )
      .bind(user.id, (existing as any).date, id)
      .all();

    const otherTotal = (dayActivities[0] as any)?.total || 0;
    if (otherTotal + data.duration_minutes > 1440) {
      return c.json(
        {
          error: `Cannot update activity. Total minutes would exceed 1440 minutes (24 hours).`,
        },
        400
      );
    }
  }

  const updates: string[] = [];
  const params: any[] = [];

  if (data.activity_name !== undefined) {
    updates.push("activity_name = ?");
    params.push(data.activity_name);
  }
  if (data.duration_minutes !== undefined) {
    updates.push("duration_minutes = ?");
    params.push(data.duration_minutes);
  }
  if (data.category !== undefined) {
    updates.push("category = ?");
    params.push(data.category || null);
  }
  if (data.notes !== undefined) {
    updates.push("notes = ?");
    params.push(data.notes || null);
  }

  updates.push("updated_at = CURRENT_TIMESTAMP");

  const result = await c.env.DB.prepare(
    `UPDATE activities SET ${updates.join(", ")} WHERE id = ? AND user_id = ? RETURNING *`
  )
    .bind(...params, id, user.id)
    .first();

  return c.json(result);
});

app.delete("/api/activities/:id", authMiddleware, async (c) => {
  const user = c.get("user");
  const id = c.req.param("id");

  const result = await c.env.DB.prepare(
    "DELETE FROM activities WHERE id = ? AND user_id = ? RETURNING *"
  )
    .bind(id, user.id)
    .first();

  if (!result) {
    return c.json({ error: "Activity not found" }, 404);
  }

  return c.json({ success: true });
});

// Analytics endpoint
app.get("/api/analytics", authMiddleware, async (c) => {
  const user = c.get("user");
  const startDate = c.req.query("start_date");
  const endDate = c.req.query("end_date");

  if (!startDate || !endDate) {
    return c.json({ error: "start_date and end_date are required" }, 400);
  }

  // Category breakdown
  const { results: categoryData } = await c.env.DB.prepare(
    `SELECT category, SUM(duration_minutes) as total_minutes
     FROM activities
     WHERE user_id = ? AND date >= ? AND date <= ?
     GROUP BY category`
  )
    .bind(user.id, startDate, endDate)
    .all();

  // Daily totals
  const { results: dailyData } = await c.env.DB.prepare(
    `SELECT date, SUM(duration_minutes) as total_minutes
     FROM activities
     WHERE user_id = ? AND date >= ? AND date <= ?
     GROUP BY date
     ORDER BY date ASC`
  )
    .bind(user.id, startDate, endDate)
    .all();

  return c.json({ categoryData, dailyData });
});

export default app;
