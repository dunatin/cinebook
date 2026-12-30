import type {
  BookingFoodSelection,
  BookingSeatDetail,
  Coupon,
  DatabaseSchema,
  Screen,
  Showtime,
} from "./types";
import { expandRowSeats, getPriceForCategory } from "./utils";

export function evaluateCoupon(
  coupon: Coupon | undefined,
  subtotal: number,
  cityId: string,
  userId?: string
): { valid: boolean; discount: number; message: string } {
  if (!coupon) return { valid: false, discount: 0, message: "Invalid promo code." };
  if (!coupon.isActive) return { valid: false, discount: 0, message: "This coupon is no longer active." };
  if (new Date(coupon.expiresAt).getTime() < Date.now()) {
    return { valid: false, discount: 0, message: "This coupon has expired." };
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, discount: 0, message: "Coupon usage limit has been reached." };
  }
  if (coupon.cityIds.length > 0 && !coupon.cityIds.includes(cityId)) {
    return { valid: false, discount: 0, message: "Coupon is not valid in the selected city." };
  }
  if (coupon.userId && coupon.userId !== userId) {
    return { valid: false, discount: 0, message: "Coupon is assigned to a different account." };
  }
  if (subtotal < coupon.minBookingAmount) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum order value of ₹${coupon.minBookingAmount} required.`,
    };
  }

  let discount =
    coupon.discountType === "percentage"
      ? Math.round((subtotal * coupon.discountValue) / 100)
      : coupon.discountValue;

  if (coupon.maxDiscount && discount > coupon.maxDiscount) {
    discount = coupon.maxDiscount;
  }
  discount = Math.min(discount, subtotal);
  return { valid: true, discount, message: `Saved ₹${discount} with ${coupon.code}!` };
}

export function calculateBookingTotals(
  db: DatabaseSchema,
  showtime: Showtime,
  screen: Screen,
  seatCodes: string[],
  foodSelections: Array<{ foodId: string; quantity: number }>,
  cityId: string,
  couponCode?: string,
  userId?: string
): {
  ok: boolean;
  error?: string;
  seatDetails: BookingSeatDetail[];
  foodItems: BookingFoodSelection[];
  ticketAmount: number;
  foodAmount: number;
  convenienceFee: number;
  taxAmount: number;
  discountAmount: number;
  finalAmount: number;
  appliedCoupon?: Coupon;
  couponMessage?: string;
} {
  // Build authoritative seat map
  const seatMap = new Map<string, ReturnType<typeof expandRowSeats>[number]>();
  for (const row of screen.rows) {
    for (const s of expandRowSeats(row)) {
      seatMap.set(s.code, s);
    }
  }

  const seatDetails: BookingSeatDetail[] = [];
  let ticketAmount = 0;

  for (const code of seatCodes) {
    const found = seatMap.get(code);
    if (!found || found.category === "blocked") {
      return {
        ok: false,
        error: `Seat ${code} is invalid or unavailable.`,
        seatDetails: [],
        foodItems: [],
        ticketAmount: 0,
        foodAmount: 0,
        convenienceFee: 0,
        taxAmount: 0,
        discountAmount: 0,
        finalAmount: 0,
      };
    }
    const price = getPriceForCategory(found.category, showtime);
    seatDetails.push({ code, category: found.category, price });
    ticketAmount += price;
  }

  const foodItems: BookingFoodSelection[] = [];
  let foodAmount = 0;
  for (const sel of foodSelections) {
    if (!sel.quantity || sel.quantity <= 0) continue;
    const item = db.foodItems.find((f) => f.id === sel.foodId && f.isAvailable);
    if (!item) continue;
    const qty = Math.min(20, Math.floor(sel.quantity));
    foodItems.push({ foodId: item.id, name: item.name, price: item.price, quantity: qty });
    foodAmount += item.price * qty;
  }

  const subtotal = ticketAmount + foodAmount;
  const convenienceFee = Math.round((ticketAmount * db.settings.convenienceFeePercent) / 100);
  const taxAmount = Math.round((convenienceFee * db.settings.gstPercent) / 100);

  let discountAmount = 0;
  let appliedCoupon: Coupon | undefined;
  let couponMessage: string | undefined;

  if (couponCode && couponCode.trim()) {
    const found = db.coupons.find(
      (c) => c.code.toUpperCase() === couponCode.trim().toUpperCase()
    );
    const res = evaluateCoupon(found, subtotal, cityId, userId);
    couponMessage = res.message;
    if (res.valid && found) {
      discountAmount = res.discount;
      appliedCoupon = found;
    }
  }

  const finalAmount = Math.max(0, subtotal + convenienceFee + taxAmount - discountAmount);
  return {
    ok: true,
    seatDetails,
    foodItems,
    ticketAmount,
    foodAmount,
    convenienceFee,
    taxAmount,
    discountAmount,
    finalAmount,
    appliedCoupon,
    couponMessage,
  };
}
