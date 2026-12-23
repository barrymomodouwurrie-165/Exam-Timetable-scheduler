import "dotenv/config";
import { createInterface } from "node:readline";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Admin from "../models/Admin.js";
import { getPasswordProblem, hashPassword } from "../utils/passwords.js";

function askHidden(question) {
  return new Promise((resolve, reject) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    let prompted = false;
    let answered = false;
    rl.on("close", () => {
      if (!answered) reject(new Error("\nNo password was entered."));
    });
    rl._writeToOutput = (text) => {
      if (!prompted) {
        rl.output.write(text);
        prompted = true;
      }
    };
    rl.question(question, (answer) => {
      answered = true;
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function connectWithRetry(attempts = 3) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await connectDB();
      return;
    } catch (error) {
      if (attempt >= attempts) {
        throw new Error(
          `Could not connect to MongoDB (${error.message}). Check your internet connection and that your current IP address is allowed in MongoDB Atlas under Network Access, then try again.`,
        );
      }
      console.log(`Could not connect to MongoDB (${error.message}). Retrying…`);
      await mongoose.disconnect().catch(() => {});
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
}

async function main() {
  const [emailArg, ...nameParts] = process.argv.slice(2);
  const email = (emailArg || "").trim().toLowerCase();
  const name = nameParts.join(" ").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Usage: npm run create-admin -- admin@example.com "Your Name"');
  }

  await connectWithRetry();
  const existing = await Admin.findOne({ email });
  if (!existing && !name) {
    throw new Error("Give a name for the new admin after the email address.");
  }

  const password = await askHidden(
    existing ? `New password for ${email}: ` : `Password for ${email}: `,
  );
  const problem = getPasswordProblem(password);
  if (problem) throw new Error(problem);
  if ((await askHidden("Type it again: ")) !== password) {
    throw new Error("Passwords do not match.");
  }

  const passwordHash = await hashPassword(password);
  if (existing) {
    existing.passwordHash = passwordHash;
    if (name) existing.name = name;
    await existing.save();
    console.log(`Updated the password for admin ${email}.`);
  } else {
    await Admin.create({ name, email, passwordHash });
    console.log(`Created admin ${email}. Sign in at the app's #admin page.`);
  }
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
