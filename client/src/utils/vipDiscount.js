/** Fixed VIP discount applied at Point of Sale. */
export const VIP_DISCOUNT_AMOUNT = 100;

export function isVipCustomer(user) {
  return user?.isVip === true;
}

export function applyVipDiscount(subtotal, isVip = false) {
  const base = Math.round((Number(subtotal) || 0) * 100) / 100;
  if (!isVip || base <= 0) {
    return {
      originalTotalAmount: base,
      discountType: '',
      discountValue: 0,
      discountAmount: 0,
      totalAmount: base,
      isVip: false,
    };
  }

  const discountAmount = Math.min(VIP_DISCOUNT_AMOUNT, base);
  return {
    originalTotalAmount: base,
    discountType: 'amount',
    discountValue: discountAmount,
    discountAmount,
    totalAmount: Math.round((base - discountAmount) * 100) / 100,
    isVip: true,
    discountNote: 'VIP discount',
  };
}
