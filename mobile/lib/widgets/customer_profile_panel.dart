import 'package:flutter/material.dart';

import '../api/users_api.dart';
import '../theme/app_palette.dart';
import '../utils/appointment_format.dart';
import '../utils/image_url.dart';
import '../utils/profile_format.dart';

class CustomerProfilePanel extends StatelessWidget {
  const CustomerProfilePanel({
    super.key,
    required this.customer,
    this.onPhotoTap,
    this.isUploadingPhoto = false,
    this.appointments = const [],
    this.appointmentsLoading = false,
    this.onAppointmentTap,
    this.onEditClientRemarks,
    this.showDoctorRemarks = true,
  });

  final Map<String, dynamic> customer;
  final VoidCallback? onPhotoTap;
  final bool isUploadingPhoto;
  final List<Map<String, dynamic>> appointments;
  final bool appointmentsLoading;
  final ValueChanged<Map<String, dynamic>>? onAppointmentTap;
  final VoidCallback? onEditClientRemarks;
  final bool showDoctorRemarks;

  @override
  Widget build(BuildContext context) {
    final addresses = resolveCustomerAddresses(customer);
    final name = formatUserName(customer);
    final photoUrl = normalizeNetworkImageUrl(customer['photoURL']?.toString());
    final visits = [...appointments]..sort((a, b) {
      final aKey = '${a['date'] ?? ''} ${a['timeSlot'] ?? ''}';
      final bKey = '${b['date'] ?? ''} ${b['timeSlot'] ?? ''}';
      return bKey.compareTo(aKey);
    });

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          width: double.infinity,
          constraints: const BoxConstraints(minHeight: 200),
          padding: const EdgeInsets.fromLTRB(20, 36, 20, 32),
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [livePalette.paper, livePalette.backgroundAlt],
            ),
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              _ProfileAvatar(
                name: name,
                photoUrl: photoUrl,
                isUploading: isUploadingPhoto,
                onTap: onPhotoTap,
              ),
              const SizedBox(height: 18),
              Text(
                name,
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 22,
                  fontWeight: FontWeight.w700,
                  color: livePalette.text,
                  height: 1.2,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                customer['email']?.toString() ?? '—',
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: livePalette.textMuted,
                  fontSize: 15,
                  height: 1.4,
                ),
              ),
              const SizedBox(height: 12),
              Wrap(
                alignment: WrapAlignment.center,
                spacing: 8,
                runSpacing: 6,
                children: [
                  Text(
                    'Client',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      letterSpacing: 0.4,
                      color: livePalette.primary,
                    ),
                  ),
                  if (isVipUser(customer))
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0xFFFFF3E0),
                        borderRadius: BorderRadius.circular(12),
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
            ],
          ),
        ),
        Divider(color: livePalette.border, height: 1),
        _ProfileSection(
          icon: Icons.home_outlined,
          title: 'Addresses',
          count: addresses.length,
          child: addresses.isEmpty
              ? Padding(
                  padding: const EdgeInsets.only(top: 4),
                  child: Text(
                    'No saved addresses.',
                    style: TextStyle(
                      color: livePalette.textMuted,
                      fontSize: 14,
                      height: 1.5,
                    ),
                  ),
                )
              : Column(
                  children: [
                    for (var i = 0; i < addresses.length; i++) ...[
                      if (i > 0) Divider(color: livePalette.border, height: 1),
                      _AddressRow(address: addresses[i]),
                    ],
                  ],
                ),
        ),
        Divider(color: livePalette.border, height: 1),
        _ProfileSection(
          title: 'Personal details',
          child: _DetailList(
            fields: [
              _DetailEntry(Icons.person_outline, 'First name', customer['firstName']?.toString()),
              _DetailEntry(Icons.person_outline, 'Middle name', customer['middleName']?.toString()),
              _DetailEntry(Icons.person_outline, 'Last name', customer['lastName']?.toString()),
              _DetailEntry(Icons.wc_outlined, 'Gender', getGenderLabel(customer['gender']?.toString())),
              _DetailEntry(Icons.cake_outlined, 'Birth date', formatDisplayDate(customer['birthDate'])),
            ],
          ),
        ),
        Divider(color: livePalette.border, height: 1),
        _ProfileSection(
          title: 'Account',
          child: _DetailList(
            fields: [
              _DetailEntry(Icons.email_outlined, 'Email', customer['email']?.toString()),
              _DetailEntry(Icons.event_outlined, 'Joined', formatDisplayDate(customer['createdAt'])),
              _DetailEntry(Icons.update_outlined, 'Last updated', formatDisplayDate(customer['updatedAt'])),
            ],
          ),
        ),
        Divider(color: livePalette.border, height: 1),
        _ProfileSection(
          icon: Icons.medical_information_outlined,
          title: 'Health information',
          child: _HealthBlock(customer: customer),
        ),
        Divider(color: livePalette.border, height: 1),
        _ProfileSection(
          icon: Icons.notes_outlined,
          title: 'Remarks',
          trailing: onEditClientRemarks == null
              ? null
              : TextButton(
                  onPressed: onEditClientRemarks,
                  child: const Text('Edit'),
                ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _RemarkBlock(
                label: 'Client remarks',
                value: customer['clientRemarks']?.toString(),
                emptyLabel: 'No client remarks yet.',
              ),
              if (showDoctorRemarks) ...[
                const SizedBox(height: 16),
                _RemarkBlock(
                  label: 'Doctor remarks',
                  value: customer['doctorRemarks']?.toString(),
                  emptyLabel: 'No doctor remarks yet.',
                ),
              ],
            ],
          ),
        ),
        Divider(color: livePalette.border, height: 1),
        _ProfileSection(
          icon: Icons.receipt_long_outlined,
          title: 'Transaction history',
          count: visits.length,
          child: appointmentsLoading
              ? const Padding(
                  padding: EdgeInsets.symmetric(vertical: 12),
                  child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
                )
              : visits.isEmpty
                  ? Text(
                      'No visits or payments yet.',
                      style: TextStyle(
                        color: livePalette.textMuted,
                        fontSize: 14,
                        height: 1.5,
                      ),
                    )
                  : Column(
                      children: [
                        for (var i = 0; i < visits.length; i++) ...[
                          if (i > 0) Divider(color: livePalette.border, height: 1),
                          _VisitRow(
                            visit: visits[i],
                            onTap: onAppointmentTap == null
                                ? null
                                : () => onAppointmentTap!(visits[i]),
                          ),
                        ],
                      ],
                    ),
        ),
      ],
    );
  }
}

class _HealthBlock extends StatelessWidget {
  const _HealthBlock({required this.customer});

  final Map<String, dynamic> customer;

  @override
  Widget build(BuildContext context) {
    final answers = customer['healthQuestionnaire'] is Map
        ? (customer['healthQuestionnaire']['answers'] is List
            ? customer['healthQuestionnaire']['answers'] as List
            : const [])
        : const [];

    final fields = <_DetailEntry>[
      _DetailEntry(
        Icons.medical_information_outlined,
        'Allergies',
        customer['allergies']?.toString(),
      ),
      _DetailEntry(
        Icons.medication_outlined,
        'Medications',
        customer['medications']?.toString(),
      ),
      _DetailEntry(
        Icons.history_edu_outlined,
        'Medical history',
        customer['medicalHistory']?.toString(),
      ),
      ..._healthAttachmentEntries(customer['healthAttachments']),
    ];

    final hasSummary = fields.any((field) {
          final value = field.value;
          return value != null && value.trim().isNotEmpty;
        }) ||
        answers.isNotEmpty;

    if (!hasSummary) {
      return Text(
        'No health information on file yet.',
        style: TextStyle(color: livePalette.textMuted, fontSize: 14, height: 1.5),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _DetailList(fields: fields),
        if (answers.isNotEmpty) ...[
          const SizedBox(height: 16),
          Text(
            'Health questionnaire',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: livePalette.textMuted,
            ),
          ),
          const SizedBox(height: 8),
          for (final raw in answers)
            if (raw is Map) ...[
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      raw['label']?.toString() ?? 'Question',
                      style: TextStyle(fontSize: 11, color: livePalette.textMuted),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      [
                        raw['answer']?.toString(),
                        raw['details']?.toString(),
                      ].where((part) => part != null && part.trim().isNotEmpty).join(' — '),
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: livePalette.text,
                        height: 1.4,
                      ),
                    ),
                  ],
                ),
              ),
            ],
        ],
      ],
    );
  }

  List<_DetailEntry> _healthAttachmentEntries(dynamic attachments) {
    if (attachments is! List) return const [];

    return attachments
        .whereType<Map>()
        .map((item) {
          final name = item['name']?.toString().trim();
          final url = item['url']?.toString().trim();
          if (name == null || name.isEmpty || url == null || url.isEmpty) {
            return null;
          }
          return _DetailEntry(Icons.attach_file, name, url);
        })
        .whereType<_DetailEntry>()
        .toList();
  }
}

class _RemarkBlock extends StatelessWidget {
  const _RemarkBlock({
    required this.label,
    required this.value,
    required this.emptyLabel,
  });

  final String label;
  final String? value;
  final String emptyLabel;

  @override
  Widget build(BuildContext context) {
    final text = value?.trim() ?? '';
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: livePalette.textMuted,
          ),
        ),
        const SizedBox(height: 6),
        Text(
          text.isEmpty ? emptyLabel : text,
          style: TextStyle(
            fontSize: 14,
            height: 1.45,
            color: text.isEmpty ? livePalette.textMuted : livePalette.text,
          ),
        ),
      ],
    );
  }
}

class _VisitRow extends StatelessWidget {
  const _VisitRow({
    required this.visit,
    this.onTap,
  });

  final Map<String, dynamic> visit;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final service = visit['service']?.toString().trim().isNotEmpty == true
        ? visit['service'].toString()
        : 'Procedure';
    final when = [
      visit['date']?.toString(),
      visit['timeSlot']?.toString(),
    ].whereType<String>().where((part) => part.trim().isNotEmpty).join(' · ');
    final doctor = visit['doctor']?.toString().trim() ?? '';
    final payment = appointmentPaymentStatusLabel(visit['paymentStatus']?.toString());
    final status = appointmentStatusLabel(
      visit['confirmed'] == true,
      status: visit['status']?.toString(),
    );
    final amount = formatAppointmentAmount(
      visit['totalAmount'] ?? visit['amountCollected'],
    );

    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 12),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    service,
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 14,
                      color: livePalette.text,
                    ),
                  ),
                  if (when.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text(
                      doctor.isEmpty ? when : '$when · $doctor',
                      style: TextStyle(
                        fontSize: 12,
                        color: livePalette.textMuted,
                        height: 1.35,
                      ),
                    ),
                  ],
                  const SizedBox(height: 6),
                  Text(
                    '$status · $payment',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: livePalette.primary,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            Text(
              amount,
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w700,
                color: livePalette.text,
              ),
            ),
            if (onTap != null) ...[
              const SizedBox(width: 4),
              Icon(Icons.chevron_right, size: 18, color: livePalette.textMuted),
            ],
          ],
        ),
      ),
    );
  }
}

class _ProfileAvatar extends StatelessWidget {
  const _ProfileAvatar({
    required this.name,
    required this.photoUrl,
    required this.isUploading,
    this.onTap,
  });

  final String name;
  final String? photoUrl;
  final bool isUploading;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    const radius = 44.0;
    const size = radius * 2;

    return SizedBox(
      width: size,
      height: size,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          CircleAvatar(
            radius: radius,
            backgroundColor: livePalette.navHover,
            foregroundColor: livePalette.primary,
            backgroundImage: networkImageProvider(photoUrl),
            child: photoUrl == null
                ? Text(
                    name.isNotEmpty ? name[0].toUpperCase() : '?',
                    style: const TextStyle(
                      fontSize: 32,
                      fontWeight: FontWeight.w700,
                    ),
                  )
                : null,
          ),
          if (isUploading)
            Positioned.fill(
              child: Container(
                decoration: BoxDecoration(
                  color: livePalette.ink.withValues(alpha: 0.35),
                  shape: BoxShape.circle,
                ),
                child: Center(
                  child: SizedBox(
                    width: 28,
                    height: 28,
                    child: CircularProgressIndicator(
                      strokeWidth: 2.5,
                      color: livePalette.primaryContrast,
                    ),
                  ),
                ),
              ),
            ),
          if (onTap != null && !isUploading)
            Positioned(
              right: -2,
              bottom: -2,
              child: Material(
                color: livePalette.primary,
                shape: const CircleBorder(),
                child: InkWell(
                  onTap: onTap,
                  customBorder: const CircleBorder(),
                  child: Padding(
                    padding: const EdgeInsets.all(8),
                    child: Icon(
                      Icons.camera_alt_outlined,
                      size: 18,
                      color: livePalette.primaryContrast,
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _ProfileSection extends StatelessWidget {
  const _ProfileSection({
    required this.title,
    required this.child,
    this.icon,
    this.count,
    this.trailing,
  });

  final String title;
  final Widget child;
  final IconData? icon;
  final int? count;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 18, 12, 18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              if (icon != null) ...[
                Icon(icon, size: 18, color: livePalette.textMuted),
                const SizedBox(width: 8),
              ],
              Expanded(
                child: Row(
                  children: [
                    Text(
                      title.toUpperCase(),
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 0.5,
                        color: livePalette.textMuted,
                      ),
                    ),
                    if (count != null) ...[
                      const SizedBox(width: 8),
                      Text(
                        '$count',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: livePalette.textMuted,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              if (trailing != null) trailing!,
            ],
          ),
          const SizedBox(height: 14),
          child,
        ],
      ),
    );
  }
}

class _AddressRow extends StatelessWidget {
  const _AddressRow({required this.address});

  final Map<String, dynamic> address;

  @override
  Widget build(BuildContext context) {
    final location = formatAddressLocation(address);
    final formatted = address['formattedAddress']?.toString().trim() ?? '';
    final showFormatted = formatted.isNotEmpty && formatted != location;

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  address['contactFullName']?.toString() ?? 'Address',
                  style: TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 14,
                    color: livePalette.text,
                  ),
                ),
              ),
              if (address['isDefault'] == true)
                Text(
                  'Default',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    color: livePalette.primary,
                  ),
                ),
            ],
          ),
          if ((address['phone']?.toString().trim().isNotEmpty ?? false)) ...[
            const SizedBox(height: 6),
            Text(
              address['phone'].toString(),
              style: TextStyle(color: livePalette.text, fontSize: 14),
            ),
          ],
          if (location.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(
              location,
              style: TextStyle(
                color: livePalette.textMuted,
                fontSize: 14,
                height: 1.45,
              ),
            ),
          ],
          if (showFormatted) ...[
            const SizedBox(height: 2),
            Text(
              formatted,
              style: TextStyle(color: livePalette.textMuted, fontSize: 12),
            ),
          ],
        ],
      ),
    );
  }
}

class _DetailEntry {
  const _DetailEntry(this.icon, this.label, this.value);

  final IconData icon;
  final String label;
  final String? value;
}

class _DetailList extends StatelessWidget {
  const _DetailList({required this.fields});

  final List<_DetailEntry> fields;

  @override
  Widget build(BuildContext context) {
    final visible = fields.where((field) {
      final value = field.value;
      return value != null && value.trim().isNotEmpty;
    }).toList();

    if (visible.isEmpty) {
      return Text(
        '—',
        style: TextStyle(color: livePalette.textMuted, fontSize: 14),
      );
    }

    return Column(
      children: [
        for (var i = 0; i < visible.length; i++) ...[
          if (i > 0) const SizedBox(height: 14),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(visible[i].icon, size: 18, color: livePalette.textMuted),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      visible[i].label,
                      style: TextStyle(
                        fontSize: 11,
                        color: livePalette.textMuted,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      visible[i].value!,
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        height: 1.4,
                        color: livePalette.text,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ],
      ],
    );
  }
}
