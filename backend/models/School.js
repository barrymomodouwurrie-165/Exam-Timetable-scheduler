import mongoose from "mongoose";

const schoolSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 1 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    // Never returned by queries unless explicitly selected.
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true },
);

// Schools created before accounts existed have no email; leave them out of
// the unique index so they do not count as duplicates of each other.
schoolSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: "string" } } },
);

schoolSchema.set("toJSON", {
  transform: (_doc, school) => {
    delete school.passwordHash;
    return school;
  },
});

const School =
  mongoose.models.School || mongoose.model("School", schoolSchema);

export default School;
