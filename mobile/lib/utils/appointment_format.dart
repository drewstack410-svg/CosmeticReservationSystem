String appointmentPaymentLabel(String? method) {
  if (method == null || method.trim().isEmpty) return 'Not specified';

  switch (method.trim().toLowerCase()) {
    case 'cash':
      return 'Cash at clinic';
    case 'gcash':
      return 'GCash';
    case 'paymaya':
      return 'Maya';
    case 'qrph':
    case 'qr':
    case 'qr_ph':
      return 'QR Ph';
    default:
      return method.trim();
  }
}

String appointmentPaymentStatusLabel(String? status) {
  if (status == null || status.trim().isEmpty) return 'Not specified';

  switch (status.trim().toLowerCase()) {
    case 'paid':
      return 'Paid';
    case 'pending':
      return 'Pending payment';
    default:
      return status.trim();
  }
}

String appointmentStatusLabel(bool confirmed, {String? status}) {
  final raw = status?.trim().toLowerCase() ?? '';
  switch (raw) {
    case 'pending':
      return 'Pending';
    case 'approved':
      return 'Approved';
    case 'rejected':
      return 'Rejected';
    case 'cancelled':
      return 'Cancelled';
    case 'reschedule':
      return 'Reschedule';
    case 'completed':
      return 'Completed';
    default:
      return confirmed ? 'Approved' : 'Pending';
  }
}

String? serviceImageUrlForNames(
  Map<String, String> serviceImages,
  String? serviceField,
) {
  if (serviceField == null || serviceField.trim().isEmpty) return null;

  for (final part in serviceField.split(',')) {
    final name = part.trim().toLowerCase();
    if (name.isEmpty) continue;
    final imageUrl = serviceImages[name];
    if (imageUrl != null) return imageUrl;
  }

  return null;
}

Map<String, String> buildServiceImageMap(List<Map<String, dynamic>> services) {
  final images = <String, String>{};
  for (final service in services) {
    final name = service['name']?.toString().trim();
    final imageUrl = service['imageUrl']?.toString();
    if (name == null || name.isEmpty || imageUrl == null) continue;
    images[name.toLowerCase()] = imageUrl;
  }
  return images;
}

Map<String, dynamic>? findServiceByAppointmentName(
  List<Map<String, dynamic>> services,
  String? serviceField,
) {
  if (serviceField == null || serviceField.trim().isEmpty) return null;

  for (final part in serviceField.split(',')) {
    final target = part.trim().toLowerCase();
    if (target.isEmpty) continue;

    for (final service in services) {
      final name = service['name']?.toString().trim().toLowerCase() ?? '';
      if (name == target) return service;
    }
  }

  return null;
}

String formatAppointmentAmount(dynamic value) {
  final amount = double.tryParse(value?.toString() ?? '');
  if (amount == null) return '—';
  return '₱${amount.toStringAsFixed(2)}';
}

class AppointmentReceiptLine {
  const AppointmentReceiptLine(this.label, this.amount);

  final String label;
  final double amount;
}

/// Service, discount, total, reservation fee when that is all that was paid, amount paid, and balance.
List<AppointmentReceiptLine> appointmentReceiptLines(Map<String, dynamic> data) {
  final total = double.tryParse('${data['totalAmount'] ?? ''}') ?? 0;
  final originalRaw = data['originalTotalAmount'];
  final original = originalRaw == null
      ? total
      : (double.tryParse('$originalRaw') ?? total);
  final discount = double.tryParse('${data['discountAmount'] ?? ''}') ?? 0;
  final reservationFee = double.tryParse('${data['reservationFee'] ?? ''}') ?? 0;
  final paymentStatus = data['paymentStatus']?.toString().trim().toLowerCase() ?? '';
  final settled = paymentStatus == 'paid';

  var amountPaid = double.tryParse('${data['amountCollected'] ?? ''}') ?? 0;
  var balance = double.tryParse('${data['balanceAmount'] ?? ''}') ?? 0;

  if (settled) {
    amountPaid = total;
    balance = 0;
  } else if (amountPaid <= 0 && reservationFee > 0) {
    amountPaid = reservationFee < total || total == 0 ? reservationFee : total;
    if (total > 0 && amountPaid > total) amountPaid = total;
    balance = total - amountPaid;
    if (balance < 0) balance = 0;
  } else if (balance <= 0 && amountPaid > 0 && amountPaid + 0.009 < total) {
    balance = total - amountPaid;
    if (balance < 0) balance = 0;
  } else if (amountPaid <= 0) {
    balance = balance > 0 ? balance : total;
  }

  final feeOnly = !settled && reservationFee > 0 && amountPaid + 0.009 < total;
  final serviceLabel = data['service']?.toString().trim().isNotEmpty == true
      ? data['service'].toString().trim()
      : 'Service';
  final lines = <AppointmentReceiptLine>[
    AppointmentReceiptLine(serviceLabel, discount > 0 ? original : total),
  ];
  if (discount > 0) {
    lines.add(AppointmentReceiptLine('Discount', -discount));
  }
  lines.add(AppointmentReceiptLine('Total', total));
  if (feeOnly) {
    lines.add(AppointmentReceiptLine('Reservation fee paid', amountPaid));
    lines.add(AppointmentReceiptLine('Balance', balance));
  } else {
    if (reservationFee > 0 && reservationFee + 0.009 < total) {
      lines.add(AppointmentReceiptLine('Reservation fee', reservationFee));
    }
    lines.add(AppointmentReceiptLine('Amount paid', amountPaid));
    if (balance > 0) {
      lines.add(AppointmentReceiptLine('Balance', balance));
    }
  }
  return lines;
}
