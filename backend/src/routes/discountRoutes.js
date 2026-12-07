import { Router } from "express";
import Discount from "../models/Discount.js";
import Eligibility from "../models/Eligibility.js";
import DiscountApplication from "../models/DiscountApplication.js";
import { protect, allowRoles } from "../middleware/auth.js";
import { evaluateDiscount, calculateDiscount } from "../services/discountEngine.js";

const router = Router();
router.use(protect);

router.get("/", async (req, res) => {
  const discounts = await Discount.find({ isActive: true }).sort({ createdAt: -1 });
  res.json({ discounts });
});

router.post("/", allowRoles("ADMIN"), async (req, res) => {
  try {
    const {
      name, code, description, discountType, discountValue,
      minOrderValue, allowedCategories, allowedRoles, usageLimit
    } = req.body;

    if (!name || !code || !["PERCENTAGE", "FIXED"].includes(discountType) ||
        !Number.isFinite(Number(discountValue)) || Number(discountValue) <= 0) {
      return res.status(400).json({ message: "Provide valid name, code, discount type and value" });
    }
    if (discountType === "PERCENTAGE" && Number(discountValue) > 100) {
      return res.status(400).json({ message: "Percentage discount cannot exceed 100" });
    }
    const discount = await Discount.create({
      name, code: code.toUpperCase().trim(), description, discountType,
      discountValue: Number(discountValue),
      conditions: {
        minOrderValue: Number(minOrderValue || 0),
        allowedCategories: allowedCategories || [],
        allowedRoles: allowedRoles || []
      },
      usageLimit: Number(usageLimit || 0),
      createdBy: req.user._id
    });
    res.status(201).json({ discount });
  } catch (error) {
    res.status(400).json({ message: "Could not create discount", error: error.message });
  }
});

router.patch("/:id", allowRoles("ADMIN"), async (req, res) => {
  try {
    const allowed = ["name", "description", "isActive", "usageLimit", "conditions"];
    const updates = {};
    for (const key of allowed) if (req.body[key] !== undefined) updates[key] = req.body[key];
    const discount = await Discount.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!discount) return res.status(404).json({ message: "Discount not found" });
    res.json({ discount });
  } catch (error) {
    res.status(400).json({ message: "Could not update discount", error: error.message });
  }
});

router.delete("/:id", allowRoles("ADMIN"), async (req, res) => {
  const discount = await Discount.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!discount) return res.status(404).json({ message: "Discount not found" });
  res.json({ message: "Discount deactivated", discount });
});

router.post("/:id/check", allowRoles("CUSTOMER"), async (req, res) => {
  try {
    const orderValue = Number(req.body.orderValue);
    const discount = await Discount.findById(req.params.id);
    if (!discount) return res.status(404).json({ message: "Discount not found" });
    const result = evaluateDiscount(discount, req.user, orderValue);
    await Eligibility.create({
      user: req.user._id, discount: discount._id, orderValue,
      eligible: result.eligible, reasons: result.reasons
    });
    res.json({ ...result, discountId: discount._id });
  } catch (error) {
    res.status(400).json({ message: "Eligibility check failed", error: error.message });
  }
});

router.post("/:id/apply", allowRoles("CUSTOMER"), async (req, res) => {
  try {
    const orderValue = Number(req.body.orderValue);
    if (!Number.isFinite(orderValue) || orderValue <= 0) {
      return res.status(400).json({ message: "Order value must be greater than zero" });
    }

    // Re-read and evaluate at application time; never trust a previous check.
    const discount = await Discount.findById(req.params.id);
    if (!discount) return res.status(404).json({ message: "Discount not found" });
    const result = evaluateDiscount(discount, req.user, orderValue);
    await Eligibility.create({
      user: req.user._id, discount: discount._id, orderValue,
      eligible: result.eligible, reasons: result.reasons
    });
    if (!result.eligible) {
      return res.status(403).json({ message: "Discount cannot be applied", reasons: result.reasons });
    }

    // Atomic usage reservation prevents two requests exceeding a finite limit.
    const filter = { _id: discount._id, isActive: true };
    if (discount.usageLimit > 0) filter.usageCount = { $lt: discount.usageLimit };
    const reserved = await Discount.findOneAndUpdate(filter, { $inc: { usageCount: 1 } }, { new: true });
    if (!reserved) {
      return res.status(403).json({ message: "Discount usage limit has been reached" });
    }

    const discountAmount = calculateDiscount(reserved, orderValue);
    const finalAmount = Number((orderValue - discountAmount).toFixed(2));
    try {
      const application = await DiscountApplication.create({
        user: req.user._id, discount: reserved._id, orderValue,
        discountAmount, finalAmount
      });
      return res.status(201).json({
        message: "Discount applied successfully",
        application: {
          id: application._id, orderValue, discountAmount, finalAmount,
          discountCode: reserved.code
        }
      });
    } catch (error) {
      await Discount.updateOne({ _id: reserved._id, usageCount: { $gt: 0 } }, { $inc: { usageCount: -1 } });
      throw error;
    }
  } catch (error) {
    res.status(500).json({ message: "Could not apply discount", error: error.message });
  }
});

router.get("/reports/usage", allowRoles("ADMIN"), async (req, res) => {
  const [discounts, totalApplications, recentApplications] = await Promise.all([
    Discount.find().sort({ createdAt: -1 }),
    DiscountApplication.countDocuments(),
    DiscountApplication.find().populate("user", "name email").populate("discount", "name code")
      .sort({ createdAt: -1 }).limit(100)
  ]);
  res.json({ discounts, totalApplications, recentApplications });
});

router.get("/history/me", allowRoles("CUSTOMER"), async (req, res) => {
  const [checks, applications] = await Promise.all([
    Eligibility.find({ user: req.user._id }).populate("discount", "name code").sort({ createdAt: -1 }).limit(100),
    DiscountApplication.find({ user: req.user._id }).populate("discount", "name code").sort({ createdAt: -1 }).limit(100)
  ]);
  res.json({ checks, applications });
});

export default router;
