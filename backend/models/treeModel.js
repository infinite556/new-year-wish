import mongoose from "mongoose";

const treeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    displayName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },

    treeId: {
      type: String,
      required: true,
      default: "classic",
      trim: true,
    },

    greetingMessage: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },

    theme: {
      treeStyle: {
        type: String,
        default: "classic",
      },

      treeColor: {
        type: String,
        default: "#228B22",
      },

      background: {
        type: String,
        default: "snow",
      },

      ornaments: {
        type: [String],
        default: [],
      },

      lights: {
        type: Boolean,
        default: true,
      },
    },
  },
  {
    timestamps: true,
  },
);

export const Tree = mongoose.model("Tree", treeSchema);
