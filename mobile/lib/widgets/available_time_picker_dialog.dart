import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/app_palette.dart';

Future<String?> showAvailableSlotTimePicker({
  required BuildContext context,
  required List<String> timeSlots,
  required List<String> bookedTimes,
  String? selectedTime,
}) {
  return showDialog<String>(
    context: context,
    builder: (dialogContext) => _AvailableSlotTimePickerDialog(
      timeSlots: timeSlots,
      bookedTimes: bookedTimes,
      initialSelection: selectedTime,
    ),
  );
}

class _ParsedSlot {
  const _ParsedSlot({
    required this.raw,
    required this.hour12,
    required this.minute,
    required this.period,
  });

  final String raw;
  final int hour12;
  final int minute;
  final String period;

  String get hourLabel => '$hour12';

  String get displayLabel =>
      '$hour12:${minute.toString().padLeft(2, '0')} $period';
}

_ParsedSlot? _parseSlot(String slot) {
  final parts = slot.trim().split(' ');
  if (parts.length < 2) return null;

  final hm = parts[0].split(':');
  final hour = int.tryParse(hm.first);
  if (hour == null) return null;

  final minute = hm.length > 1 ? (int.tryParse(hm[1]) ?? 0) : 0;
  final period = parts[1].toUpperCase();
  if (period != 'AM' && period != 'PM') return null;

  return _ParsedSlot(
    raw: slot,
    hour12: hour,
    minute: minute.clamp(0, 59),
    period: period,
  );
}

String _composeSlot(int hour, int minute, String period) {
  return '$hour:${minute.toString().padLeft(2, '0')} $period';
}

class _AvailableSlotTimePickerDialog extends StatefulWidget {
  const _AvailableSlotTimePickerDialog({
    required this.timeSlots,
    required this.bookedTimes,
    this.initialSelection,
  });

  final List<String> timeSlots;
  final List<String> bookedTimes;
  final String? initialSelection;

  @override
  State<_AvailableSlotTimePickerDialog> createState() =>
      _AvailableSlotTimePickerDialogState();
}

class _AvailableSlotTimePickerDialogState
    extends State<_AvailableSlotTimePickerDialog> {
  int? _selectedHour;
  late String _period;
  late final TextEditingController _minuteController;
  String? _validationMessage;

  static const double _dialSize = 280;
  static const double _slotSize = 54;

  @override
  void initState() {
    super.initState();
    _minuteController = TextEditingController(text: '00');

    final initial = widget.initialSelection;
    final parsedInitial = initial != null ? _parseSlot(initial) : null;

    if (parsedInitial != null && _isAvailable(initial!)) {
      _selectedHour = parsedInitial.hour12;
      _period = parsedInitial.period;
      _minuteController.text =
          parsedInitial.minute.toString().padLeft(2, '0');
    } else {
      _period = _defaultPeriod();
    }
  }

  @override
  void dispose() {
    _minuteController.dispose();
    super.dispose();
  }

  bool _isBooked(String slot) => widget.bookedTimes.contains(slot);

  bool _isAvailable(String slot) => !_isBooked(slot);

  List<_ParsedSlot> get _parsedSlots =>
      widget.timeSlots.map(_parseSlot).whereType<_ParsedSlot>().toList();

  List<_ParsedSlot> get _periodSlots =>
      _parsedSlots.where((slot) => slot.period == _period).toList();

  bool _hourIsScheduled(int hour, String period) => _parsedSlots
      .any((slot) => slot.hour12 == hour && slot.period == period);

  List<int> _availableMinutesForHour(int hour, String period) {
    if (!_hourIsScheduled(hour, period)) return [];

    final minutes = <int>[];
    for (var minute = 0; minute < 60; minute++) {
      final slot = _composeSlot(hour, minute, period);
      if (!_isBooked(slot)) {
        minutes.add(minute);
      }
    }
    return minutes;
  }

  String _formatMinuteRanges(List<int> minutes) {
    if (minutes.isEmpty) return 'none';

    final sorted = [...minutes]..sort();
    final ranges = <String>[];
    var rangeStart = sorted.first;
    var rangeEnd = sorted.first;

    for (var i = 1; i < sorted.length; i++) {
      if (sorted[i] == rangeEnd + 1) {
        rangeEnd = sorted[i];
        continue;
      }

      ranges.add(_formatSingleMinuteRange(rangeStart, rangeEnd));
      rangeStart = sorted[i];
      rangeEnd = sorted[i];
    }

    ranges.add(_formatSingleMinuteRange(rangeStart, rangeEnd));
    return ranges.join(', ');
  }

  String _formatSingleMinuteRange(int start, int end) {
    final startLabel = start.toString().padLeft(2, '0');
    final endLabel = end.toString().padLeft(2, '0');
    return start == end ? startLabel : '$startLabel–$endLabel';
  }

  String get _availabilityHint {
    if (_availableSlots.isEmpty) {
      return 'Try another date or doctor.';
    }

    if (_selectedHour == null) {
      return 'Select an hour to see available minutes.';
    }

    final minutes = _availableMinutesForHour(_selectedHour!, _period);
    if (minutes.isEmpty) {
      return 'No available minutes for $_selectedHour $_period.';
    }

    return 'Available minutes: ${_formatMinuteRanges(minutes)}';
  }

  bool _periodHasSlots(String period) =>
      _parsedSlots.any((slot) => slot.period == period);

  bool _periodHasAvailableSlots(String period) => _parsedSlots
      .where((slot) => slot.period == period)
      .any((slot) => _isAvailable(slot.raw));

  List<String> get _availableSlots =>
      widget.timeSlots.where(_isAvailable).toList();

  String _defaultPeriod() {
    if (_periodHasAvailableSlots('AM')) return 'AM';
    if (_periodHasAvailableSlots('PM')) return 'PM';
    if (_periodHasSlots('AM')) return 'AM';
    return 'PM';
  }

  int? get _parsedMinutes {
    final text = _minuteController.text.trim();
    if (text.isEmpty) return null;
    final value = int.tryParse(text);
    if (value == null || value < 0 || value > 59) return null;
    return value;
  }

  String? _composedSlot() {
    if (_selectedHour == null) return null;
    final minutes = _parsedMinutes;
    if (minutes == null) return null;
    return _composeSlot(_selectedHour!, minutes, _period);
  }

  void _validateSelection() {
    final slot = _composedSlot();
    if (_selectedHour == null) {
      _validationMessage = 'Select an hour on the dial.';
      return;
    }
    if (_parsedMinutes == null) {
      _validationMessage = 'Enter minutes from 00 to 59.';
      return;
    }
    if (!_hourIsScheduled(_selectedHour!, _period)) {
      _validationMessage = 'This hour is not available.';
      return;
    }
    if (_isBooked(slot!)) {
      _validationMessage = '$slot is already booked.';
      return;
    }
    final allowedMinutes = _availableMinutesForHour(_selectedHour!, _period);
    if (!allowedMinutes.contains(_parsedMinutes)) {
      _validationMessage = 'Choose a minute within the available range.';
      return;
    }
    _validationMessage = null;
  }

  void _setPeriod(String period) {
    if (_period == period) return;

    setState(() {
      _period = period;
      final hour = _selectedHour;
      if (hour != null) {
        final stillValid = _periodSlots.any((slot) => slot.hour12 == hour);
        if (!stillValid) _selectedHour = null;
      }
      _validationMessage = null;
    });
  }

  void _selectHour(_ParsedSlot slot) {
    setState(() {
      _selectedHour = slot.hour12;
      _minuteController.text = slot.minute.toString().padLeft(2, '0');
      _validationMessage = null;
    });
  }

  static Offset _positionForHour(int hour, double center, double radius) {
    final radians = hour * math.pi / 6;
    return Offset(
      center + radius * math.sin(radians),
      center - radius * math.cos(radians),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final maxHeight = MediaQuery.sizeOf(context).height * 0.88;
    final dialSize = math.min(_dialSize, MediaQuery.sizeOf(context).width - 72);
    final center = dialSize / 2;
    final slotRadius = dialSize * 0.34;

    return Dialog(
      backgroundColor: livePalette.paper,
      insetPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
      child: ConstrainedBox(
        constraints: BoxConstraints(maxHeight: maxHeight),
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(0, 16, 0, 8),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                'Select time',
                style: theme.textTheme.titleMedium?.copyWith(
                  color: livePalette.text,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                _availableSlots.isEmpty
                    ? 'No available times'
                    : 'Booked hours are disabled',
                style: TextStyle(fontSize: 12, color: livePalette.textMuted),
              ),
              const SizedBox(height: 12),
              _DayPeriodSelector(
                period: _period,
                amEnabled: _periodHasSlots('AM'),
                pmEnabled: _periodHasSlots('PM'),
                onChanged: _setPeriod,
              ),
              const SizedBox(height: 12),
              SizedBox(
                width: dialSize,
                height: dialSize,
                child: Stack(
                  children: [
                    CustomPaint(
                      size: Size(dialSize, dialSize),
                      painter: _DialPainter(
                        selectedHour: _selectedHour,
                        hasSelection: _selectedHour != null,
                      ),
                    ),
                    for (final slot in _periodSlots)
                      _buildSlot(slot, center, slotRadius),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              _TimeEntryRow(
                selectedHour: _selectedHour,
                period: _period,
                minuteController: _minuteController,
                onMinutesChanged: () {
                  setState(() => _validationMessage = null);
                },
              ),
              if (_validationMessage != null) ...[
                const SizedBox(height: 6),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 20),
                  child: Text(
                    _validationMessage!,
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 12, color: livePalette.error),
                  ),
                ),
              ],
              const SizedBox(height: 6),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 20),
                child: Text(
                  _availabilityHint,
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 12, color: livePalette.textMuted),
                ),
              ),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  TextButton(
                    onPressed: () => Navigator.pop(context),
                    child: const Text('Cancel'),
                  ),
                  TextButton(
                    onPressed: () {
                      setState(_validateSelection);
                      if (_validationMessage == null) {
                        Navigator.pop(context, _composedSlot());
                      }
                    },
                    child: const Text('OK'),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSlot(
    _ParsedSlot slot,
    double center,
    double slotRadius,
  ) {
    final position = _positionForHour(slot.hour12, center, slotRadius);
    final available = _isAvailable(slot.raw);
    final isSelected = _selectedHour == slot.hour12;

    return Positioned(
      left: position.dx - _slotSize / 2,
      top: position.dy - _slotSize / 2,
      child: _SlotButton(
        label: slot.hourLabel,
        fullLabel: slot.raw,
        isSelected: isSelected,
        isDisabled: !available,
        onTap: available ? () => _selectHour(slot) : null,
      ),
    );
  }
}

class _TimeEntryRow extends StatelessWidget {
  const _TimeEntryRow({
    required this.selectedHour,
    required this.period,
    required this.minuteController,
    required this.onMinutesChanged,
  });

  final int? selectedHour;
  final String period;
  final TextEditingController minuteController;
  final VoidCallback onMinutesChanged;

  @override
  Widget build(BuildContext context) {
    final hourLabel = selectedHour?.toString() ?? '--';

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text(
            hourLabel,
            style: TextStyle(
              fontSize: 28,
              fontWeight: FontWeight.w600,
              color: livePalette.text,
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 8),
            child: Text(
              ':',
              style: TextStyle(
                fontSize: 28,
                fontWeight: FontWeight.w500,
                color: livePalette.textMuted,
              ),
            ),
          ),
          SizedBox(
            width: 56,
            child: TextField(
              controller: minuteController,
              enabled: selectedHour != null,
              keyboardType: TextInputType.number,
              textAlign: TextAlign.center,
              maxLength: 2,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly],
              style: TextStyle(
                fontSize: 28,
                fontWeight: FontWeight.w600,
                color: livePalette.text,
              ),
              decoration: InputDecoration(
                counterText: '',
                isDense: true,
                contentPadding: const EdgeInsets.symmetric(vertical: 8),
                hintText: '00',
                hintStyle: TextStyle(color: livePalette.textMuted),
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
                  borderSide: BorderSide(color: livePalette.primary, width: 2),
                ),
              ),
              onChanged: (_) => onMinutesChanged(),
            ),
          ),
          const SizedBox(width: 10),
          Text(
            period,
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w600,
              color: livePalette.primary,
            ),
          ),
        ],
      ),
    );
  }
}

class _DayPeriodSelector extends StatelessWidget {
  const _DayPeriodSelector({
    required this.period,
    required this.amEnabled,
    required this.pmEnabled,
    required this.onChanged,
  });

  final String period;
  final bool amEnabled;
  final bool pmEnabled;
  final ValueChanged<String> onChanged;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24),
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: livePalette.backgroundAlt,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: livePalette.border),
        ),
        child: Row(
          children: [
            Expanded(
              child: _PeriodChip(
                label: 'AM',
                selected: period == 'AM',
                enabled: amEnabled,
                onTap: amEnabled ? () => onChanged('AM') : null,
              ),
            ),
            Expanded(
              child: _PeriodChip(
                label: 'PM',
                selected: period == 'PM',
                enabled: pmEnabled,
                onTap: pmEnabled ? () => onChanged('PM') : null,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _PeriodChip extends StatelessWidget {
  const _PeriodChip({
    required this.label,
    required this.selected,
    required this.enabled,
    this.onTap,
  });

  final String label;
  final bool selected;
  final bool enabled;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final background = !enabled
        ? Colors.transparent
        : selected
            ? livePalette.primary
            : Colors.transparent;

    final textColor = !enabled
        ? livePalette.textMuted.withValues(alpha: 0.5)
        : selected
            ? livePalette.primaryContrast
            : livePalette.text;

    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(9),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(
            color: background,
            borderRadius: BorderRadius.circular(9),
          ),
          alignment: Alignment.center,
          child: Text(
            label,
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: textColor,
            ),
          ),
        ),
      ),
    );
  }
}

class _SlotButton extends StatelessWidget {
  const _SlotButton({
    required this.label,
    required this.fullLabel,
    required this.isSelected,
    required this.isDisabled,
    this.onTap,
  });

  final String label;
  final String fullLabel;
  final bool isSelected;
  final bool isDisabled;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final background = isDisabled
        ? livePalette.backgroundAlt
        : isSelected
            ? livePalette.primary
            : livePalette.paper;

    final borderColor = isDisabled
        ? livePalette.border
        : isSelected
            ? livePalette.primary
            : livePalette.border;

    final textColor = isDisabled
        ? livePalette.textMuted
        : isSelected
            ? livePalette.primaryContrast
            : livePalette.text;

    final button = Container(
      width: _AvailableSlotTimePickerDialogState._slotSize,
      height: _AvailableSlotTimePickerDialogState._slotSize,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: background,
        border: Border.all(
          color: borderColor,
          width: isSelected ? 2 : 1,
        ),
      ),
      alignment: Alignment.center,
      child: Text(
        label,
        style: TextStyle(
          fontSize: 16,
          fontWeight: FontWeight.w600,
          color: textColor,
          decoration: isDisabled ? TextDecoration.lineThrough : null,
          decorationColor: livePalette.textMuted,
        ),
      ),
    );

    if (onTap == null) {
      return Tooltip(
        message: '$fullLabel is booked',
        child: Opacity(opacity: 0.55, child: button),
      );
    }

    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        customBorder: const CircleBorder(),
        child: button,
      ),
    );
  }
}

class _DialPainter extends CustomPainter {
  _DialPainter({
    required this.selectedHour,
    required this.hasSelection,
  });

  final int? selectedHour;
  final bool hasSelection;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = size.width / 2 - 8;

    canvas.drawCircle(
      center,
      radius,
      Paint()
        ..color = livePalette.backgroundAlt
        ..style = PaintingStyle.fill,
    );

    canvas.drawCircle(
      center,
      radius,
      Paint()
        ..color = livePalette.border
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.5,
    );

    final tickPaint = Paint()
      ..color = livePalette.border
      ..strokeWidth = 1.2
      ..strokeCap = StrokeCap.round;

    for (var hour = 1; hour <= 12; hour++) {
      final radians = hour * math.pi / 6;
      final outer = Offset(
        center.dx + (radius - 6) * math.sin(radians),
        center.dy - (radius - 6) * math.cos(radians),
      );
      final inner = Offset(
        center.dx + (radius - (hour % 3 == 0 ? 16 : 10)) * math.sin(radians),
        center.dy - (radius - (hour % 3 == 0 ? 16 : 10)) * math.cos(radians),
      );
      canvas.drawLine(inner, outer, tickPaint);
    }

    if (selectedHour != null && hasSelection) {
      final handRadians = selectedHour! * math.pi / 6;
      final handEnd = Offset(
        center.dx + (radius * 0.42) * math.sin(handRadians),
        center.dy - (radius * 0.42) * math.cos(handRadians),
      );

      canvas.drawLine(
        center,
        handEnd,
        Paint()
          ..color = livePalette.primary
          ..strokeWidth = 3
          ..strokeCap = StrokeCap.round,
      );
      canvas.drawCircle(center, 5, Paint()..color = livePalette.primary);
    }
  }

  @override
  bool shouldRepaint(covariant _DialPainter oldDelegate) {
    return oldDelegate.selectedHour != selectedHour ||
        oldDelegate.hasSelection != hasSelection;
  }
}
