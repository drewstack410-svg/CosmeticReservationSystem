import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';

import '../api/appointments_api.dart';
import '../api/doctors_api.dart';
import '../api/services_api.dart';
import '../api/users_api.dart' hide isVipUser;
import '../theme/app_palette.dart';
import '../utils/doctor_availability.dart';
import '../utils/service_offer.dart';
import '../utils/vip_discount.dart';
import '../widgets/booking_slot_calendar.dart';
import '../widgets/service_search_filters.dart';
import '../widgets/service_selector.dart';
import '../widgets/skeletons/skeletons.dart';
import 'payment_page.dart';

class AppointmentsPage extends StatefulWidget {
  final String userUid;

  const AppointmentsPage({
    super.key,
    required this.userUid,
  });

  @override
  State<AppointmentsPage> createState() => AppointmentsPageState();
}

class _AppointmentFormData {
  const _AppointmentFormData({
    required this.userData,
    required this.services,
    required this.doctors,
  });

  final Map<String, dynamic> userData;
  final List<Map<String, dynamic>> services;
  final List<Map<String, dynamic>> doctors;
}

class AppointmentsPageState extends State<AppointmentsPage> {
  String? selectedTime;
  DateTime? selectedDate;
  List<String> selectedServices = [];
  /// doctor name → booked time slots for [selectedDate]
  Map<String, List<String>> _bookedByDoctor = {};
  bool _loadingBookedTimes = false;
  bool _submittingReservation = false;
  late DateTime _visibleMonth;
  late TextEditingController _serviceSearchController;
  late Future<_AppointmentFormData> _formDataFuture;
  String _selectedServiceSpecialty = ServiceFilters.allSpecialties;

  final timeSlots = kBookingTimeSlots;

  @override
  void initState() {
    super.initState();
    final tomorrow = DateTime.now().add(const Duration(days: 1));
    _visibleMonth = DateTime(tomorrow.year, tomorrow.month);
    _serviceSearchController = TextEditingController();
    _formDataFuture = _loadFormData();
  }

  @override
  void dispose() {
    _serviceSearchController.dispose();
    super.dispose();
  }

  Future<_AppointmentFormData> _loadFormData() async {
    final results = await Future.wait([
      _getUserData(),
      fetchServices(),
      fetchDoctors(),
    ]);
    return _AppointmentFormData(
      userData: (results[0] as Map<String, dynamic>?) ?? {},
      services: List<Map<String, dynamic>>.from(results[1] as List),
      doctors: List<Map<String, dynamic>>.from(results[2] as List),
    );
  }

  Future<Map<String, dynamic>?> _getUserData() async {
    return fetchUser(widget.userUid);
  }

  double _totalAmount(List<Map<String, dynamic>> services) {
    return services.fold<double>(
      0,
      (total, service) => selectedServices.contains(service['name']?.toString())
          ? total + serviceOfferOf(service).salePrice
          : total,
    );
  }

  List<Map<String, dynamic>> _assignedDoctors(
    List<Map<String, dynamic>> doctors,
    List<Map<String, dynamic>> services,
  ) {
    return resolveAssignedDoctorsForSelectedServices(
      doctors,
      services,
      selectedServices,
    );
  }

  Map<String, dynamic>? _availabilityFor(Map<String, dynamic> doctor) {
    return normalizeDoctorAvailability(doctor['availability']);
  }

  bool _isDateOpenForAssignedDoctors(
    DateTime day,
    List<Map<String, dynamic>> assignedDoctors,
  ) {
    if (assignedDoctors.isEmpty) return false;
    for (final doctor in assignedDoctors) {
      if (!isDoctorDateBookable(_availabilityFor(doctor), day)) {
        return false;
      }
    }
    return true;
  }

  List<String> _openSlotsForAssignedDoctors(
    List<Map<String, dynamic>> assignedDoctors,
  ) {
    if (selectedDate == null || assignedDoctors.isEmpty) return [];

    Set<String>? intersection;
    for (final doctor in assignedDoctors) {
      final name = doctor['name']?.toString() ?? '';
      final slots = availableSlotsForDoctorDate(
        _availabilityFor(doctor),
        selectedDate!,
        allSlots: timeSlots,
      );
      final booked = _bookedByDoctor[name] ?? const <String>[];
      final open = slots.where((slot) => !booked.contains(slot)).toSet();
      intersection = intersection == null ? open : intersection.intersection(open);
    }

    if (intersection == null || intersection.isEmpty) return [];
    return timeSlots.where(intersection.contains).toList();
  }

  String _assignedDoctorsLabel(List<Map<String, dynamic>> assignedDoctors) {
    final names = assignedDoctors
        .map((doctor) => doctor['name']?.toString().trim() ?? '')
        .where((name) => name.isNotEmpty)
        .toList();
    if (names.isEmpty) return '';
    if (names.length == 1) return names.first;
    return names.join(', ');
  }

  Future<void> _onServicesChanged(
    List<String> selection, {
    required List<Map<String, dynamic>> doctors,
    required List<Map<String, dynamic>> services,
  }) async {
    setState(() {
      selectedServices = selection;
      selectedTime = null;
    });

    final assigned = _assignedDoctors(doctors, services);
    if (selection.isEmpty || assigned.isEmpty) {
      setState(() {
        selectedDate = null;
        _bookedByDoctor = {};
      });
      return;
    }

    if (selectedDate != null &&
        !_isDateOpenForAssignedDoctors(selectedDate!, assigned)) {
      setState(() {
        selectedDate = null;
        _bookedByDoctor = {};
      });
      return;
    }

    if (selectedDate != null) {
      await _loadBookedTimes(assigned);
    }
  }

  DateTime get _earliestBookableDay {
    final now = DateTime.now();
    return DateTime(now.year, now.month, now.day + 1);
  }

  DateTime get _latestBookableDay => DateTime.now().add(const Duration(days: 365));

  bool _monthIsInRange(DateTime month) {
    final cursor = DateTime(month.year, month.month);
    final first = DateTime(_earliestBookableDay.year, _earliestBookableDay.month);
    final last = DateTime(_latestBookableDay.year, _latestBookableDay.month);
    return !cursor.isBefore(first) && !cursor.isAfter(last);
  }

  bool _isCalendarDayOpen(
    DateTime day,
    List<Map<String, dynamic>> assignedDoctors,
  ) {
    final date = DateTime(day.year, day.month, day.day);
    if (date.isBefore(_earliestBookableDay) || date.isAfter(_latestBookableDay)) {
      return false;
    }
    if (assignedDoctors.isEmpty) return false;
    return _isDateOpenForAssignedDoctors(date, assignedDoctors);
  }

  Future<void> _selectCalendarDate(
    DateTime day,
    List<Map<String, dynamic>> doctors,
    List<Map<String, dynamic>> services,
  ) async {
    final assigned = _assignedDoctors(doctors, services);
    if (assigned.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'This service has no default specialist yet. Contact the clinic.',
          ),
        ),
      );
      return;
    }

    setState(() {
      selectedDate = DateTime(day.year, day.month, day.day);
      selectedTime = null;
    });
    await _loadBookedTimes(assigned);
  }

  Future<void> _loadBookedTimes(List<Map<String, dynamic>> assignedDoctors) async {
    if (selectedDate == null || assignedDoctors.isEmpty) {
      setState(() {
        _bookedByDoctor = {};
        _loadingBookedTimes = false;
      });
      return;
    }

    setState(() => _loadingBookedTimes = true);

    final dateStr =
        '${selectedDate!.month}/${selectedDate!.day}/${selectedDate!.year}';
    final next = <String, List<String>>{};
    for (final doctor in assignedDoctors) {
      final name = doctor['name']?.toString().trim() ?? '';
      if (name.isEmpty) continue;
      try {
        next[name] = await fetchBookedSlots(doctor: name, date: dateStr);
      } catch (_) {
        next[name] = const [];
      }
    }

    if (!mounted) return;
    setState(() {
      _bookedByDoctor = next;
      _loadingBookedTimes = false;
      if (selectedTime != null) {
        final open = _openSlotsForAssignedDoctors(assignedDoctors);
        if (!open.contains(selectedTime)) {
          selectedTime = null;
        }
      }
    });
  }

  bool get _canReserve =>
      selectedDate != null &&
      selectedTime != null &&
      selectedServices.isNotEmpty &&
      !_submittingReservation;

  /// Kept for dashboard FAB compatibility (now reserves, does not pay).
  bool get canProceedToPayment => _canReserve;

  Future<void> proceedToPayment() => submitReservation();

  Future<void> submitReservation() async {
    if (!_canReserve) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Complete services, date, and time first.'),
        ),
      );
      return;
    }

    final data = await _formDataFuture;
    if (!mounted) return;

    final assigned = _assignedDoctors(data.doctors, data.services);
    if (assigned.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'This service has no default specialist yet. Contact the clinic.',
          ),
        ),
      );
      return;
    }

    // Specialist is confirmed later by clinic staff; slots already follow the
    // service default doctor's schedule.
    const doctorName = '';
    final userData = data.userData;
    final vip = isVipUser(userData);
    final email = userData['email']?.toString().trim().isNotEmpty == true
        ? userData['email'].toString().trim()
        : (FirebaseAuth.instance.currentUser?.email?.trim() ?? '');
    final name = formatUserName(userData);
    final pricing = applyVipDiscount(
      _totalAmount(data.services),
      isVip: vip,
    );
    final dateStr =
        '${selectedDate!.month}/${selectedDate!.day}/${selectedDate!.year}';

    final reservationFee = _reservationFeeForServices(
      data.services,
      selectedServices,
    );

    setState(() => _submittingReservation = true);

    try {
      if (!mounted) return;

      await Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => PaymentPage(
            doctor: doctorName,
            date: dateStr,
            timeSlot: selectedTime!,
            service: selectedServices.join(', '),
            email: email,
            userName: name,
            totalAmount: pricing.totalAmount,
            reservationFee: reservationFee,
            userUid: widget.userUid,
          ),
        ),
      );

      if (!mounted) return;
      setState(() {
        selectedServices = [];
        selectedDate = null;
        selectedTime = null;
        _bookedByDoctor = {};
      });
    } catch (err) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            err.toString().replaceFirst('ApiException: ', '').trim().isEmpty
                ? 'Could not open booking payment. Please try again.'
                : err.toString().replaceFirst('Exception: ', ''),
          ),
        ),
      );
    } finally {
      if (mounted) {
        setState(() => _submittingReservation = false);
      }
    }
  }

  double _reservationFeeForServices(
    List<Map<String, dynamic>> services,
    List<String> selectedNames,
  ) {
    double fee = 0;
    for (final name in selectedNames) {
      Map<String, dynamic>? match;
      for (final service in services) {
        if (service['name']?.toString() == name) {
          match = service;
          break;
        }
      }
      if (match == null) continue;
      final price = serviceOfferOf(match).salePrice;
      var reservation =
          double.tryParse(match['reservationFee']?.toString() ?? '') ?? 0;
      if (reservation < 0) reservation = 0;
      if (price > 0 && reservation > price) reservation = price;
      fee += reservation;
    }
    return fee;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: FutureBuilder<_AppointmentFormData>(
          future: _formDataFuture,
          builder: (context, snapshot) {
            if (snapshot.connectionState == ConnectionState.waiting) {
              return const AppointmentsPageSkeleton();
            }

            if (snapshot.hasError || !snapshot.hasData) {
              return Center(
                child: Text(
                  'Failed to load booking form.',
                  style: TextStyle(color: livePalette.error),
                ),
              );
            }

            final services = snapshot.data!.services;
            final doctors = snapshot.data!.doctors;
            final userData = snapshot.data!.userData;
            final vip = isVipUser(userData);
            final pricing = applyVipDiscount(
              _totalAmount(services),
              isVip: vip,
            );
            final specialties = ServiceFilters.specialtyOptions(services);
            final filteredServices = ServiceFilters.apply(
              services,
              specialty: _selectedServiceSpecialty,
              searchQuery: _serviceSearchController.text,
            );
            final assigned = _assignedDoctors(doctors, services);
            final openSlots = _openSlotsForAssignedDoctors(assigned);
            final assignedLabel = _assignedDoctorsLabel(assigned);

            return SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          'Book appointment',
                          style: TextStyle(
                            fontSize: 17,
                            fontWeight: FontWeight.w600,
                            color: livePalette.text,
                          ),
                        ),
                      ),
                      if (vip)
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFFF3E0),
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(color: const Color(0xFFFFB74D)),
                          ),
                          child: const Text(
                            'VIP · ₱100 off',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: Color(0xFFE65100),
                            ),
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    vip
                        ? 'You are a VIP client. A ₱100 discount is applied to your booking. '
                            'Available days and times follow the default specialist set on each service. '
                            'Clinic staff will confirm the final assignment.'
                        : 'Book at least 1 day in advance. Available days and times follow the '
                            'default specialist set on each service. Clinic staff will confirm '
                            'your doctor and notify you when the schedule is set.',
                    style: TextStyle(
                      fontSize: 12,
                      color: livePalette.textMuted,
                      height: 1.4,
                    ),
                  ),
                  if (vip) ...[
                    const SizedBox(height: 10),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: const Color(0xFFFFF8E1),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: const Color(0xFFFFE082)),
                      ),
                      child: const Text(
                        'VIP member — enjoy ₱100 off this reservation.',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFFE65100),
                        ),
                      ),
                    ),
                  ],
                  const SizedBox(height: 16),
                  const _SectionLabel(title: 'Services'),
                  const SizedBox(height: 4),
                  Text(
                    '1 service per reservation',
                    style: TextStyle(fontSize: 12, color: livePalette.textMuted),
                  ),
                  const SizedBox(height: 8),
                  if (services.isNotEmpty)
                    ServiceSearchFiltersBar(
                      searchController: _serviceSearchController,
                      specialties: specialties,
                      selectedSpecialty: _selectedServiceSpecialty,
                      onSearchChanged: (_) => setState(() {}),
                      onSpecialtyChanged: (value) {
                        setState(() => _selectedServiceSpecialty = value);
                      },
                    ),
                  if (services.isNotEmpty) const SizedBox(height: 8),
                  ServiceSelector(
                    services: filteredServices,
                    selectedServices: selectedServices,
                    emptyMessage: 'No services match your search.',
                    onSelectionChanged: (selection) {
                      _onServicesChanged(
                        selection,
                        doctors: doctors,
                        services: services,
                      );
                    },
                  ),
                  if (selectedServices.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Align(
                      alignment: Alignment.centerRight,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          if (vip && pricing.discountAmount > 0) ...[
                            Text(
                              'Subtotal · ₱${pricing.originalTotal.toStringAsFixed(2)}',
                              style: TextStyle(
                                fontSize: 12,
                                color: livePalette.textMuted,
                              ),
                            ),
                            Text(
                              'VIP −₱${pricing.discountAmount.toStringAsFixed(0)}',
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color: Color(0xFFE65100),
                              ),
                            ),
                            const SizedBox(height: 2),
                          ],
                          Text(
                            'Total · ₱${pricing.totalAmount.toStringAsFixed(2)}',
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                              color: livePalette.text,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.only(top: 8),
                      child: Text(
                        assigned.isEmpty
                            ? 'This service has no default specialist. Ask the clinic to assign one in Services.'
                            : assigned.length == 1
                                ? 'Schedule follows $assignedLabel (default for this service). Staff will confirm the assignment.'
                                : 'Schedule follows ${assigned.length} default specialists ($assignedLabel). Only shared open days and times are shown.',
                        style: TextStyle(
                          fontSize: 12,
                          color: assigned.isEmpty
                              ? livePalette.error
                              : livePalette.textMuted,
                        ),
                      ),
                    ),
                  ],
                  const SizedBox(height: 16),
                  BookingSlotCalendar(
                    visibleMonth: _visibleMonth,
                    selectedDate: selectedDate,
                    selectedTime: selectedTime,
                    timeSlots: timeSlots,
                    openSlots: openSlots,
                    loadingSlots: _loadingBookedTimes,
                    canPickDates: selectedServices.isNotEmpty && assigned.isNotEmpty,
                    isDayOpen: (day) => _isCalendarDayOpen(day, assigned),
                    onPreviousMonth: _monthIsInRange(
                      DateTime(_visibleMonth.year, _visibleMonth.month - 1),
                    )
                        ? () => setState(() {
                              _visibleMonth = DateTime(
                                _visibleMonth.year,
                                _visibleMonth.month - 1,
                              );
                            })
                        : null,
                    onNextMonth: _monthIsInRange(
                      DateTime(_visibleMonth.year, _visibleMonth.month + 1),
                    )
                        ? () => setState(() {
                              _visibleMonth = DateTime(
                                _visibleMonth.year,
                                _visibleMonth.month + 1,
                              );
                            })
                        : null,
                    onDateSelected: (day) => _selectCalendarDate(day, doctors, services),
                    onSlotSelected: (slot) => setState(() => selectedTime = slot),
                  ),
                  const SizedBox(height: 12),
                  const _FirstComeBookingNotice(),
                  if (_submittingReservation) ...[
                    const SizedBox(height: 16),
                    Center(
                      child: CircularProgressIndicator(
                        color: livePalette.primary,
                      ),
                    ),
                  ],
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}

class _SectionLabel extends StatelessWidget {
  const _SectionLabel({required this.title});

  final String title;

  @override
  Widget build(BuildContext context) {
    return Text(
      title,
      style: TextStyle(
        fontSize: 13,
        fontWeight: FontWeight.w600,
        color: livePalette.text,
      ),
    );
  }
}

/// Visible cue for conflict / race booking: clients get 10 minutes to pay.
class _FirstComeBookingNotice extends StatelessWidget {
  const _FirstComeBookingNotice();

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: livePalette.primary.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: livePalette.primary.withValues(alpha: 0.25)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(Icons.hourglass_top_rounded, size: 20, color: livePalette.primary),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '10-minute booking window',
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: livePalette.text,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  'After you continue, you have 10 minutes to complete payment. '
                  'Booking is first come, first served so the same time cannot be double-booked.',
                  style: TextStyle(
                    fontSize: 12,
                    height: 1.4,
                    color: livePalette.textMuted,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
