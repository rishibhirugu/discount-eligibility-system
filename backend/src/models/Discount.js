import mongoose from "mongoose";

const discountSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  description: { type: String, default: "" },
  discountType: { type: String, enum: ["PERCENTAGE", "FIXED"], required: true },
  discountValue: { type: Number, required: true, min: 0 },
  conditions: {
    minOrderValue: { type: Number, default: 0, min: 0 },
    allowedCategories: [{ type: String, enum: ["REGULAR", "SILVER", "GOLD", "PLATINUM"] }],
    allowedRoles: [{ type: String, enum: ["CUSTOMER", "ADMIN"] }]
  },
  usageLimit: { type: Number, default: 0, min: 0 },
  usageCount: { type: Number, default: 0, min: 0 },
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

export default mongoose.model("Discount", discountSchema);
