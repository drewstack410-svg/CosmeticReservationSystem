import 'package:flutter/material.dart';

import '../theme/app_palette.dart';
import '../utils/service_offer.dart';

class ServiceOfferPrice extends StatelessWidget {
  const ServiceOfferPrice({
    super.key,
    required this.service,
    this.alignEnd = false,
    this.priceSize = 12,
  });

  final Map<String, dynamic> service;
  final bool alignEnd;
  final double priceSize;

  @override
  Widget build(BuildContext context) {
    final offer = serviceOfferOf(service);
    return Column(
      crossAxisAlignment:
          alignEnd ? CrossAxisAlignment.end : CrossAxisAlignment.start,
      children: [
        if (offer.promoType.isNotEmpty)
          Text(
            offer.promoType,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w700,
              color: livePalette.primary,
            ),
          ),
        if (offer.promoPrice != null)
          Text(
            formatServicePeso(offer.regularPrice),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 10,
              decoration: TextDecoration.lineThrough,
              color: livePalette.textMuted,
            ),
          ),
        Text(
          formatServicePeso(offer.salePrice),
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(
            fontSize: priceSize,
            fontWeight: FontWeight.w600,
            color: livePalette.text,
          ),
        ),
      ],
    );
  }
}
