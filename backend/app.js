import cors from "cors";
import express from "express";
import adminRouter from "./routes/admin.js";
import authRouter from "./routes/auth.js";
import timetablesRouter from "./routes/timetables.js";

const app = express();
const allowedOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable("x-powered-by");
// credentials: true lets the browser send the sign-in cookie, but only from
// the origins listed above.
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});
app.use("/api/admin", adminRouter);
app.use("/api/auth", authRouter);
app.use("/api/schools/:schoolId/timetables", timetablesRouter);
app.use((_req, res) => {
  res.status(404).json({ error: "Route not found." });
});
app.use((error, _req, res, _next) => {
  const status =
    error.status ||
    (error.name === "ValidationError" || error.name === "CastError" ? 400 : 500);

  if (status >= 500) {
    console.error("API error:", error);
  }
  res.status(status).json({
    error: status >= 500 ? "Internal server error." : error.message,
  });
});

export default app;
