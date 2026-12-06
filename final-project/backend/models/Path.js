import mongoose from "mongoose";

const stepSchema = new mongoose.Schema({
  articleTitle: { type: String, required: true, trim: true }
});

const pathSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  startedAt: { type: Date, default: Date.now },
  steps: { type: [stepSchema], default: [] },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    index: true
  }
});

export default mongoose.model("Path", pathSchema);
