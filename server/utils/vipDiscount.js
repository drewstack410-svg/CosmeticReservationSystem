/** Fixed VIP discount applied at Point of Sale. */
const VIP_DISCOUNT_AMOUNT = 100;

function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function applyVipDiscount(subtotal, isVip = false) {
  const base = roundMoney(subtotal);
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
    totalAmount: roundMoney(base - discountAmount),
    isVip: true,
    discountNote: 'VIP discount',
  };
}

module.exports = {
  VIP_DISCOUNT_AMOUNT,
  applyVipDiscount,
};
