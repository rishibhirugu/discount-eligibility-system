/*
 * Every configured condition is checked. A single failed condition makes
 * the discount ineligible. Empty category/role arrays mean unrestricted.
 */
export function evaluateDiscount(discount, user, orderValue) {
  const failures = [];
  const conditions = discount.conditions || {};

  if (!Number.isFinite(orderValue) || orderValue <= 0) {
    failures.push("Order value must be greater than zero");
  }
  if (orderValue < (conditions.minOrderValue || 0)) {
    failures.push(`Minimum order value is ${conditions.minOrderValue}`);
  }
  if (conditions.allowedCategories?.length &&
      !conditions.allowedCategories.includes(user.category)) {
    failures.push("Your customer category is not eligible");
  }
  if (conditions.allowedRoles?.length &&
      !conditions.allowedRoles.includes(user.role)) {
    failures.push("Your user role is not eligible");
  }
  if (!discount.isActive) failures.push("This discount is inactive");
  if (discount.usageLimit > 0 && discount.usageCount >= discount.usageLimit) {
    failures.push("This discount has reached its usage limit");
  }

  return { eligible: failures.length === 0, reasons: failures };
}

export function calculateDiscount(discount, orderValue) {
  const raw = discount.discountType === "PERCENTAGE"
    ? orderValue * discount.discountValue / 100
    : discount.discountValue;
  // A discount can never reduce the payable amount below zero.
  return Math.min(Number(raw.toFixed(2)), orderValue);
}
