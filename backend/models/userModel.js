import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import validator from "validator";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
    },
    phone: {
      type: String,
      required: false,
    },
    email: {
      type: String,
      required: [true, "Please provide your email"],
      unique: true,
      lowercase: true,
      validate: [validator.isEmail, "Please provide a valid email"],
    },
    password: {
      type: String,
      required: function () {
        return !this.googleId;
      },
      minlength: 8,
      validate: {
        validator: function (value) {
          return (
            /[a-z]/.test(value) &&
            /[A-Z]/.test(value) &&
            /\d/.test(value) &&
            /[^A-Za-z0-9]/.test(value)
          );
        },
        message:
          "Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character. Example: Test123#",
      },
      select: false,
    },
    role: {
      type: String,
      enum: ["user" , "admin"],
      default: "user",
      required: true,
    },
    pointsBlance: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    emailVerified: { type: Boolean, default: false },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
      select: false,
    },
    tokenVersion: { type: Number, default: 0, select: false },
    passwordConfirm: {
      type: String,
      required: [function () { return !this.googleId; }, "Please confirm your password"],
      validate: {
        // This only works on CREATE and SAVE!!!
        validator: function (el) {
          return el === this.password;
        },
        message: "Passwords are not the same!",
      },
    },
  },
  {
    timestamps: true,
  },
);
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  this.password = await bcrypt.hash(this.password, 12);
  // Delete passwordConfirm field
  this.passwordConfirm = undefined;
});
userSchema.methods.correctPassword = async function (
  passwordEntered,
  userPassword,
) {
  return await bcrypt.compare(passwordEntered, userPassword);
};

export const User = mongoose.model("User", userSchema);
