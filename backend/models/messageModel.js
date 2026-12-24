import mongoose from "mongoose";
const messageSchema = new mongoose.Schema(
  {
    tree: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tree",
      required: true,
    },

    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    senderType: {
      type: String,
      enum: ["anonymous", "named"],
      required: true,
    },

    senderName: {
      type: String,
      trim: true,
      maxlength: 50,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);
messageSchema.index({ tree: 1, createdAt: -1 });

export const Message = mongoose.model("Message", messageSchema);
