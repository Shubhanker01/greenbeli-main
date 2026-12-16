const mongoose = require("mongoose");

const bannerSchema = new mongoose.Schema(
  {
    imageSrc: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0 && arr.every((s) => typeof s === "string" && s.trim().length > 0),
        message: "At least one valid imageSrc URL is required",
      },
    },
    altTitle: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Banner", bannerSchema);
