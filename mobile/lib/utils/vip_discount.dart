/// Fixed VIP discount (matches website Point of Sale).
const double vipDiscountAmount = 100;

bool isVipUser(Map<String, dynamic>? user) {
  if (user == null) return false;
  return user['isVip'] == true;
}

class VipPricing {
  const VipPricing({
    required this.originalTotal,
    required this.discountAmount,
    required this.totalAmount,
    required this.isVip,
  });

  final double originalTotal;
  final double discountAmount;
  final double totalAmount;
  final bool isVip;
}

VipPricing applyVipDiscount(double subtotal, {required bool isVip}) {
  final base = (subtotal * 100).round() / 100;
  if (!isVip || base <= 0) {
    return VipPricing(
      originalTotal: base,
      discountAmount: 0,
      totalAmount: base,
      isVip: false,
    );
  }

  final discount =
      vipDiscountAmount > base ? base : vipDiscountAmount;
  final total = ((base - discount) * 100).round() / 100;
  return VipPricing(
    originalTotal: base,
    discountAmount: discount,
    totalAmount: total,
    isVip: true,
  );
}
