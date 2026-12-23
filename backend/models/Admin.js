import mongoose from "mongoose";

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 1 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    passwordHash: { type: String, required: true, select: false },
    lastSignInAt: { type: Date, default: null },
  },
  { timestamps: true },
);

adminSchema.set("toJSON", {
  transform: (_doc, admin) => {
    delete admin.passwordHash;
    return admin;
  },
});

const Admin = mongoose.models.Admin || mongoose.model("Admin", adminSchema);

export default Admin;
