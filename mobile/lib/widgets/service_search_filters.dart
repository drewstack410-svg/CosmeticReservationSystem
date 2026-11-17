import 'package:flutter/material.dart';

import '../theme/app_palette.dart';

class ServiceFilters {
  ServiceFilters._();

  static const String allSpecialties = '__all__';

  static List<String> specialtyOptions(List<Map<String, dynamic>> services) {
    final seen = <String>{};
    final options = <String>[];

    for (final service in services) {
      final specialty = service['specialty']?.toString().trim() ?? '';
      if (specialty.isEmpty) continue;

      final key = specialty.toLowerCase();
      if (seen.add(key)) {
        options.add(specialty);
      }
    }

    options.sort((a, b) => a.toLowerCase().compareTo(b.toLowerCase()));
    return options;
  }

  static List<Map<String, dynamic>> bySpecialty(
    List<Map<String, dynamic>> services,
    String specialty,
  ) {
    if (specialty == allSpecialties || specialty.trim().isEmpty) {
      return services;
    }

    final normalized = specialty.trim().toLowerCase();
    return services.where((service) {
      final value = service['specialty']?.toString().trim().toLowerCase() ?? '';
      return value == normalized;
    }).toList();
  }

  static List<Map<String, dynamic>> bySearch(
    List<Map<String, dynamic>> services,
    String query,
  ) {
    final normalized = query.trim().toLowerCase();
    if (normalized.isEmpty) return services;

    return services.where((service) {
      final name = service['name']?.toString().toLowerCase() ?? '';
      final specialty = service['specialty']?.toString().toLowerCase() ?? '';
      final description = service['description']?.toString().toLowerCase() ?? '';
      return name.contains(normalized) ||
          specialty.contains(normalized) ||
          description.contains(normalized);
    }).toList();
  }

  static List<Map<String, dynamic>> apply(
    List<Map<String, dynamic>> services, {
    required String specialty,
    required String searchQuery,
  }) {
    return bySearch(bySpecialty(services, specialty), searchQuery);
  }
}

class ServiceSearchFiltersBar extends StatefulWidget {
  const ServiceSearchFiltersBar({
    super.key,
    required this.searchController,
    required this.specialties,
    required this.selectedSpecialty,
    required this.onSpecialtyChanged,
    this.onSearchChanged,
  });

  final TextEditingController searchController;
  final List<String> specialties;
  final String selectedSpecialty;
  final ValueChanged<String> onSpecialtyChanged;
  final ValueChanged<String>? onSearchChanged;

  @override
  State<ServiceSearchFiltersBar> createState() => _ServiceSearchFiltersBarState();
}

class _ServiceSearchFiltersBarState extends State<ServiceSearchFiltersBar> {
  @override
  void initState() {
    super.initState();
    widget.searchController.addListener(_onSearchControllerChanged);
  }

  @override
  void dispose() {
    widget.searchController.removeListener(_onSearchControllerChanged);
    super.dispose();
  }

  void _onSearchControllerChanged() {
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: TextField(
            controller: widget.searchController,
            onChanged: widget.onSearchChanged,
            style: TextStyle(fontSize: 13, color: livePalette.text),
            decoration: InputDecoration(
              hintText: 'Search services',
              hintStyle: TextStyle(fontSize: 13, color: livePalette.textMuted),
              isDense: true,
              contentPadding: const EdgeInsets.symmetric(vertical: 10),
              prefixIcon: Icon(
                Icons.search,
                size: 18,
                color: livePalette.textMuted,
              ),
              suffixIcon: widget.searchController.text.isEmpty
                  ? null
                  : IconButton(
                      icon: Icon(
                        Icons.close,
                        size: 18,
                        color: livePalette.textMuted,
                      ),
                      onPressed: () {
                        widget.searchController.clear();
                        widget.onSearchChanged?.call('');
                      },
                    ),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
                borderSide: BorderSide(color: livePalette.border),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
                borderSide: BorderSide(color: livePalette.border),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
                borderSide: BorderSide(color: livePalette.primary, width: 1.5),
              ),
            ),
          ),
        ),
        if (widget.specialties.isNotEmpty) ...[
          const SizedBox(width: 8),
          ServiceSpecialtyFilter(
            specialties: widget.specialties,
            selected: widget.selectedSpecialty,
            onSelected: widget.onSpecialtyChanged,
          ),
        ],
      ],
    );
  }
}

class ServiceSpecialtyFilter extends StatelessWidget {
  const ServiceSpecialtyFilter({
    super.key,
    required this.specialties,
    required this.selected,
    required this.onSelected,
  });

  final List<String> specialties;
  final String selected;
  final ValueChanged<String> onSelected;

  @override
  Widget build(BuildContext context) {
    final label = selected == ServiceFilters.allSpecialties ? 'All service type' : selected;

    return PopupMenuButton<String>(
      onSelected: onSelected,
      offset: const Offset(0, 36),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      itemBuilder: (context) => [
        PopupMenuItem<String>(
          value: ServiceFilters.allSpecialties,
          height: 40,
          child: const Text('All service type', style: TextStyle(fontSize: 13)),
        ),
        ...specialties.map(
          (specialty) => PopupMenuItem<String>(
            value: specialty,
            height: 40,
            child: Text(specialty, style: const TextStyle(fontSize: 13)),
          ),
        ),
      ],
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
        decoration: BoxDecoration(
          color: livePalette.paper,
          border: Border.all(color: livePalette.border),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.tune, size: 14, color: livePalette.primary),
            const SizedBox(width: 4),
            ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 110),
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w500,
                  color: livePalette.text,
                ),
              ),
            ),
            Icon(Icons.arrow_drop_down, size: 18, color: livePalette.textMuted),
          ],
        ),
      ),
    );
  }
}
