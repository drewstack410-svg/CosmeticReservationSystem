class ServiceOffer {
  const ServiceOffer({
    required this.promoType,
    required this.promoPrice,
    required this.regularPrice,
    required this.salePrice,
  });

  final String promoType;
  final double? promoPrice;
  final double regularPrice;
  final double salePrice;

  bool get hasPromo => promoType.isNotEmpty || promoPrice != null;
}

/// Promo is optional. A promo price below the regular price is what the client pays.
ServiceOffer serviceOfferOf(Map<String, dynamic> service) {
  final regularRaw = double.tryParse(service['amount']?.toString() ?? '') ?? 0;
  final regularPrice = regularRaw < 0 ? 0.0 : regularRaw;
  final promoType = (service['promoType']?.toString() ?? '').trim();
  final raw = service['promoPrice'];
  double? promoPrice;
  if (raw != null && raw.toString().trim().isNotEmpty) {
    final parsed = double.tryParse(raw.toString());
    if (parsed != null && parsed >= 0 && parsed < regularPrice) {
      promoPrice = parsed;
    }
  }
  return ServiceOffer(
    promoType: promoType,
    promoPrice: promoPrice,
    regularPrice: regularPrice,
    salePrice: promoPrice ?? regularPrice,
  );
}

String formatServicePeso(double value) => '₱${value.toStringAsFixed(2)}';
