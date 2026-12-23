import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";
import { assertAuthConfigured } from "./middleware/auth.js";
import { activateExistingSchools } from "./models/School.js";

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  assertAuthConfigured();
  await connectDB();
  await activateExistingSchools();
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer().catch((error) => {
  console.error("Server startup error:", error);
  process.exitCode = 1;
});

