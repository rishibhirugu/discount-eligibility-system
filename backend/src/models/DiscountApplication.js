import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  discount: { type: mongoose.Schema.Types.ObjectId, ref: "Discount", required: true },
  orderValue: { type: Number, required: true },
  discountAmount: { type: Number, required: true },
  finalAmount: { type: Number, required: true },
  appliedAt: { type: Date, default: Date.now }
}, { timestamps: true });

export default mongoose.model("DiscountApplication", applicationSchema);
