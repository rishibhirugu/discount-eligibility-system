import mongoose from "mongoose";

const eligibilitySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  discount: { type: mongoose.Schema.Types.ObjectId, ref: "Discount", required: true },
  orderValue: { type: Number, required: true },
  eligible: { type: Boolean, required: true },
  reasons: [{ type: String }],
  checkedAt: { type: Date, default: Date.now }
}, { timestamps: true });

export default mongoose.model("Eligibility", eligibilitySchema);
