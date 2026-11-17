import 'package:flutter/material.dart';

import '../theme/app_palette.dart';
import '../utils/image_url.dart';
import 'service_offer_price.dart';

class ServiceSelector extends StatelessWidget {
  const ServiceSelector({
    super.key,
    required this.services,
    required this.selectedServices,
    required this.onSelectionChanged,
    this.emptyMessage = 'No services found.',
  });

  final List<Map<String, dynamic>> services;
  final List<String> selectedServices;
  final ValueChanged<List<String>> onSelectionChanged;
  final String emptyMessage;

  void _toggleService(String name) {
    if (selectedServices.contains(name)) {
      onSelectionChanged(const []);
      return;
    }
    onSelectionChanged([name]);
  }

  @override
  Widget build(BuildContext context) {
    if (services.isEmpty) {
      return Text(
        emptyMessage,
        style: TextStyle(color: livePalette.textMuted, fontSize: 13),
      );
    }

    return SizedBox(
      height: 168,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: services.length,
        separatorBuilder: (_, __) => const SizedBox(width: 10),
        itemBuilder: (context, index) {
          final service = services[index];
          final name = service['name']?.toString() ?? 'Service';
          final specialty = service['specialty']?.toString();
          final isSelected = selectedServices.contains(name);

          return _SelectableServiceCard(
            title: name,
            service: service,
            specialty: specialty,
            imageUrl: service['imageUrl']?.toString(),
            isSelected: isSelected,
            onTap: () => _toggleService(name),
          );
        },
      ),
    );
  }
}

class _SelectableServiceCard extends StatelessWidget {
  const _SelectableServiceCard({
    required this.title,
    required this.service,
    required this.isSelected,
    required this.onTap,
    this.specialty,
    this.imageUrl,
  });

  final String title;
  final Map<String, dynamic> service;
  final String? specialty;
  final String? imageUrl;
  final bool isSelected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final photoUrl = normalizeNetworkImageUrl(imageUrl);

    return SizedBox(
      width: 148,
      child: Material(
        color: livePalette.paper,
        borderRadius: BorderRadius.circular(10),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: DecoratedBox(
            decoration: BoxDecoration(
              border: Border.all(
                color: isSelected ? livePalette.primary : livePalette.border,
                width: isSelected ? 2 : 1,
              ),
              borderRadius: BorderRadius.circular(10),
              color: isSelected
                  ? livePalette.primary.withValues(alpha: 0.06)
                  : livePalette.paper,
            ),
            child: Stack(
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    SizedBox(
                      height: 68,
                      child: photoUrl != null
                          ? Image.network(
                              photoUrl,
                              fit: BoxFit.cover,
                              errorBuilder: (_, __, ___) =>
                                  const _ServiceImagePlaceholder(),
                            )
                          : const _ServiceImagePlaceholder(),
                    ),
                    Expanded(
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(8, 6, 8, 8),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              title,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            if (specialty != null && specialty!.trim().isNotEmpty) ...[
                              const SizedBox(height: 2),
                              Text(
                                specialty!,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 10,
                                  color: livePalette.primary,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ],
                            const Spacer(),
                            ServiceOfferPrice(service: service),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
                if (isSelected)
                  Positioned(
                    top: 6,
                    right: 6,
                    child: Container(
                      width: 20,
                      height: 20,
                      decoration: BoxDecoration(
                        color: livePalette.primary,
                        shape: BoxShape.circle,
                        border: Border.all(color: livePalette.paper, width: 1.5),
                      ),
                      child: Icon(
                        Icons.check,
                        size: 13,
                        color: livePalette.primaryContrast,
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _ServiceImagePlaceholder extends StatelessWidget {
  const _ServiceImagePlaceholder();

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: livePalette.backgroundAlt,
      child: Center(
        child: Icon(Icons.medical_services, size: 26, color: livePalette.primary),
      ),
    );
  }
}
