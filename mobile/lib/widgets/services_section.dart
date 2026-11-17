import 'package:flutter/material.dart';

import '../api/doctors_api.dart';
import '../api/services_api.dart';
import '../config/api_client.dart';
import '../screens/dashboard.dart';
import '../theme/app_palette.dart';
import '../utils/image_url.dart';
import 'service_offer_price.dart';
import '../widgets/skeletons/skeletons.dart';
import 'doctor_detail_sheet.dart';
import 'service_search_filters.dart';

class ServicesSection extends StatefulWidget {
  const ServicesSection({super.key, required this.userUid});

  final String userUid;

  @override
  State<ServicesSection> createState() => _ServicesSectionState();
}

class _ServicesData {
  const _ServicesData({
    required this.services,
    required this.doctors,
  });

  final List<Map<String, dynamic>> services;
  final List<Map<String, dynamic>> doctors;
}

class _ServicesSectionState extends State<ServicesSection> {
  late Future<_ServicesData> _dataFuture;
  String _selectedSpecialty = ServiceFilters.allSpecialties;
  late final TextEditingController _searchController;

  @override
  void initState() {
    super.initState();
    _searchController = TextEditingController();
    _dataFuture = _loadData();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<_ServicesData> _loadData() async {
    final results = await Future.wait([
      fetchServices(),
      fetchDoctors(),
    ]);

    return _ServicesData(
      services: results[0],
      doctors: results[1],
    );
  }

  Future<void> _reload() async {
    setState(() {
      _selectedSpecialty = ServiceFilters.allSpecialties;
      _searchController.clear();
      _dataFuture = _loadData();
    });
  }

  void _openServiceDetail(
    BuildContext context, {
    required Map<String, dynamic> service,
    required List<Map<String, dynamic>> alignedDoctors,
  }) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: livePalette.paper,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
      ),
      builder: (sheetContext) => _ServiceDetailSheet(
        service: service,
        alignedDoctors: alignedDoctors,
        userUid: widget.userUid,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<_ServicesData>(
      future: _dataFuture,
      builder: (context, snapshot) {
        final isLoading = snapshot.connectionState == ConnectionState.waiting;
        final services = snapshot.data?.services ?? [];
        final doctors = snapshot.data?.doctors ?? [];
        final specialties = ServiceFilters.specialtyOptions(services);
        final filteredServices = ServiceFilters.apply(
          services,
          specialty: _selectedSpecialty,
          searchQuery: _searchController.text,
        );

        if (_selectedSpecialty != ServiceFilters.allSpecialties &&
            specialties.every(
              (specialty) =>
                  specialty.toLowerCase() != _selectedSpecialty.toLowerCase(),
            )) {
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (mounted) {
              setState(() => _selectedSpecialty = ServiceFilters.allSpecialties);
            }
          });
        }

        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Services',
              style: TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w600,
                color: livePalette.text,
                letterSpacing: 0.2,
              ),
            ),
            if (!isLoading && services.isNotEmpty) ...[
              const SizedBox(height: 8),
              ServiceSearchFiltersBar(
                searchController: _searchController,
                specialties: specialties,
                selectedSpecialty: _selectedSpecialty,
                onSearchChanged: (_) => setState(() {}),
                onSpecialtyChanged: (value) {
                  setState(() => _selectedSpecialty = value);
                },
              ),
            ],
            const SizedBox(height: 10),
            if (isLoading)
              const ServicesSectionSkeleton()
            else if (snapshot.hasError)
              _ServicesError(
                message: snapshot.error is ApiException
                    ? (snapshot.error as ApiException).message
                    : 'Failed to load services.',
                onRetry: _reload,
              )
            else if (services.isEmpty)
              Text(
                'No services found.',
                style: TextStyle(color: livePalette.textMuted, fontSize: 13),
              )
            else if (filteredServices.isEmpty)
              Text(
                'No services match your search.',
                style: TextStyle(color: livePalette.textMuted, fontSize: 13),
              )
            else
              SizedBox(
                height: 188,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: filteredServices.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 10),
                  itemBuilder: (context, index) {
                    final service = filteredServices[index];
                    final specialty = service['specialty']?.toString();
                    final alignedDoctors =
                        filterDoctorsBySpecialty(doctors, specialty);

                    return _ServiceCompactCard(
                      title: service['name']?.toString() ?? 'Service',
                      service: service,
                      imageUrl: service['imageUrl']?.toString(),
                      specialty: specialty,
                      onTap: () => _openServiceDetail(
                        context,
                        service: service,
                        alignedDoctors: alignedDoctors,
                      ),
                    );
                  },
                ),
              ),
          ],
        );
      },
    );
  }
}

class _ServicesError extends StatelessWidget {
  const _ServicesError({
    required this.message,
    required this.onRetry,
  });

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(message, style: TextStyle(color: livePalette.error, fontSize: 13)),
        const SizedBox(height: 8),
        OutlinedButton(onPressed: onRetry, child: const Text('Retry')),
      ],
    );
  }
}

class _ServiceCompactCard extends StatelessWidget {
  const _ServiceCompactCard({
    required this.title,
    required this.service,
    required this.onTap,
    this.imageUrl,
    this.specialty,
  });

  final String title;
  final Map<String, dynamic> service;
  final String? imageUrl;
  final String? specialty;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final photoUrl = normalizeNetworkImageUrl(imageUrl);

    return SizedBox(
      width: 152,
      child: Material(
        color: livePalette.paper,
        borderRadius: BorderRadius.circular(10),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: DecoratedBox(
            decoration: BoxDecoration(
              border: Border.all(color: livePalette.border),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SizedBox(
                  height: 72,
                  child: photoUrl != null
                      ? Image.network(
                          photoUrl,
                          fit: BoxFit.cover,
                          errorBuilder: (_, __, ___) => _ServiceImagePlaceholder(),
                        )
                      : const _ServiceImagePlaceholder(),
                ),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(8, 7, 8, 8),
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
                          const SizedBox(height: 3),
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
        child: Icon(Icons.medical_services, size: 28, color: livePalette.primary),
      ),
    );
  }
}

class _ServiceDetailSheet extends StatelessWidget {
  const _ServiceDetailSheet({
    required this.service,
    required this.alignedDoctors,
    required this.userUid,
  });

  final Map<String, dynamic> service;
  final List<Map<String, dynamic>> alignedDoctors;
  final String userUid;

  @override
  Widget build(BuildContext context) {
    final title = service['name']?.toString() ?? 'Service';
    final rawSpecialty = (service['specialty']?.toString() ?? '').trim();
    final specialtyLabel = rawSpecialty.isNotEmpty ? rawSpecialty : null;
    final photoUrl = normalizeNetworkImageUrl(service['imageUrl']?.toString());
    final bottomInset = MediaQuery.paddingOf(context).bottom;
    final maxHeight = MediaQuery.sizeOf(context).height * 0.78;

    return ConstrainedBox(
      constraints: BoxConstraints(maxHeight: maxHeight),
      child: Padding(
        padding: EdgeInsets.fromLTRB(16, 12, 16, 16 + bottomInset),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
          Center(
            child: Container(
              width: 36,
              height: 4,
              decoration: BoxDecoration(
                color: livePalette.border,
                borderRadius: BorderRadius.circular(4),
              ),
            ),
          ),
          const SizedBox(height: 14),
          if (photoUrl != null)
            ClipRRect(
              borderRadius: BorderRadius.circular(10),
              child: Image.network(
                photoUrl,
                height: 120,
                width: double.infinity,
                fit: BoxFit.cover,
                errorBuilder: (_, __, ___) => const SizedBox(
                  height: 120,
                  child: _ServiceImagePlaceholder(),
                ),
              ),
            ),
          if (photoUrl != null) const SizedBox(height: 12),
          Text(
            title,
            style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
          ),
          if (specialtyLabel != null) ...[
            const SizedBox(height: 4),
            Text(
              specialtyLabel,
              style: TextStyle(
                fontSize: 13,
                color: livePalette.primary,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
          const SizedBox(height: 6),
          ServiceOfferPrice(service: service, priceSize: 15),
          if (specialtyLabel != null) ...[
            const SizedBox(height: 14),
            Text(
              'Specialist Assigned',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: livePalette.textMuted,
              ),
            ),
            const SizedBox(height: 8),
            if (alignedDoctors.isEmpty)
              Text(
                'No specialists listed for $specialtyLabel yet.',
                style: TextStyle(fontSize: 12, color: livePalette.textMuted),
              )
            else
              SizedBox(
                height: 72,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: alignedDoctors.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 10),
                  itemBuilder: (context, index) {
                    final doctor = alignedDoctors[index];
                    final name = doctor['name']?.toString() ?? 'Specialist';
                    final imageUrl = normalizeNetworkImageUrl(
                      doctor['photoURL']?.toString() ?? doctor['imageUrl']?.toString(),
                    );

                    return InkWell(
                      onTap: () {
                        Navigator.pop(context);
                        showDoctorDetailSheet(
                          context,
                          doctorData: doctor,
                          userUid: userUid,
                        );
                      },
                      child: SizedBox(
                        width: 64,
                        child: Column(
                          children: [
                            CircleAvatar(
                              radius: 22,
                              backgroundColor: livePalette.backgroundAlt,
                              backgroundImage: networkImageProvider(imageUrl),
                              child: imageUrl == null
                                  ? Icon(Icons.person, color: livePalette.primary, size: 22)
                                  : null,
                            ),
                            const SizedBox(height: 4),
                            Text(
                              name,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              textAlign: TextAlign.center,
                              style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w500),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
              ),
          ],
          const SizedBox(height: 16),
          SizedBox(
            height: 44,
            child: FilledButton(
              onPressed: () {
                Navigator.pop(context);
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (_) => DashboardPage(
                      userUid: userUid,
                      initialIndex: 1,
                    ),
                  ),
                );
              },
              child: const Text('Book appointment'),
            ),
          ),
        ],
      ),
    ),
    );
  }
}
