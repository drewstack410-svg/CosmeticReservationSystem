import 'package:flutter/material.dart';

import '../theme/app_palette.dart';

const _weekdayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const _monthLabels = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

class BookingSlotCalendar extends StatelessWidget {
  const BookingSlotCalendar({
    super.key,
    required this.visibleMonth,
    required this.selectedDate,
    required this.selectedTime,
    required this.timeSlots,
    required this.openSlots,
    required this.loadingSlots,
    required this.canPickDates,
    required this.isDayOpen,
    required this.onPreviousMonth,
    required this.onNextMonth,
    required this.onDateSelected,
    required this.onSlotSelected,
  });

  final DateTime visibleMonth;
  final DateTime? selectedDate;
  final String? selectedTime;
  final List<String> timeSlots;
  final List<String> openSlots;
  final bool loadingSlots;
  final bool canPickDates;
  final bool Function(DateTime day) isDayOpen;
  final VoidCallback? onPreviousMonth;
  final VoidCallback? onNextMonth;
  final ValueChanged<DateTime> onDateSelected;
  final ValueChanged<String> onSlotSelected;

  bool _isSameDay(DateTime a, DateTime b) =>
      a.year == b.year && a.month == b.month && a.day == b.day;

  @override
  Widget build(BuildContext context) {
    final first = DateTime(visibleMonth.year, visibleMonth.month, 1);
    final daysInMonth = DateTime(visibleMonth.year, visibleMonth.month + 1, 0).day;
    final leading = first.weekday % 7;
    final cellCount = leading + daysInMonth;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            IconButton(
              onPressed: onPreviousMonth,
              icon: const Icon(Icons.chevron_left),
              color: livePalette.text,
            ),
            Expanded(
              child: Text(
                '${_monthLabels[visibleMonth.month - 1]} ${visibleMonth.year}',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                  color: livePalette.text,
                ),
              ),
            ),
            IconButton(
              onPressed: onNextMonth,
              icon: const Icon(Icons.chevron_right),
              color: livePalette.text,
            ),
          ],
        ),
        Row(
          children: [
            for (final label in _weekdayLabels)
              Expanded(
                child: Text(
                  label,
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    color: livePalette.textMuted,
                  ),
                ),
              ),
          ],
        ),
        const SizedBox(height: 6),
        GridView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: cellCount,
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 7,
            mainAxisSpacing: 4,
            crossAxisSpacing: 4,
            childAspectRatio: 1,
          ),
          itemBuilder: (context, index) {
            if (index < leading) return const SizedBox.shrink();
            final day = DateTime(
              visibleMonth.year,
              visibleMonth.month,
              index - leading + 1,
            );
            final open = canPickDates && isDayOpen(day);
            final selected = selectedDate != null && _isSameDay(selectedDate!, day);
            return Material(
              color: selected
                  ? livePalette.primary
                  : (open ? livePalette.paper : Colors.transparent),
              borderRadius: BorderRadius.circular(8),
              child: InkWell(
                borderRadius: BorderRadius.circular(8),
                onTap: open ? () => onDateSelected(day) : null,
                child: Center(
                  child: Text(
                    '${day.day}',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: selected || open ? FontWeight.w700 : FontWeight.w500,
                      color: selected
                          ? livePalette.primaryContrast
                          : (open ? livePalette.text : livePalette.textMuted.withValues(alpha: 0.45)),
                    ),
                  ),
                ),
              ),
            );
          },
        ),
        const SizedBox(height: 16),
        Text(
          'Available times',
          style: TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w600,
            color: livePalette.text,
          ),
        ),
        const SizedBox(height: 8),
        if (!canPickDates)
          Text(
            'Select a service to see open days and times.',
            style: TextStyle(fontSize: 12, color: livePalette.textMuted, height: 1.4),
          )
        else if (selectedDate == null)
          Text(
            'Tap an open date. Times for that day appear in the column below.',
            style: TextStyle(fontSize: 12, color: livePalette.textMuted, height: 1.4),
          )
        else if (loadingSlots)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 12),
            child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
          )
        else
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (final slot in timeSlots)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: _SlotButton(
                    label: slot,
                    available: openSlots.contains(slot),
                    selected: selectedTime == slot,
                    onTap: openSlots.contains(slot) ? () => onSlotSelected(slot) : null,
                  ),
                ),
            ],
          ),
      ],
    );
  }
}

class _SlotButton extends StatelessWidget {
  const _SlotButton({
    required this.label,
    required this.available,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool available;
  final bool selected;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final background = selected
        ? livePalette.primary
        : (available ? livePalette.paper : livePalette.backgroundAlt);
    final foreground = selected
        ? livePalette.primaryContrast
        : (available ? livePalette.text : livePalette.textMuted);
    return Material(
      color: background,
      borderRadius: BorderRadius.circular(10),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(10),
        child: Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(10),
            border: Border.all(
              color: selected ? livePalette.primary : livePalette.border,
            ),
          ),
          child: Row(
            children: [
              Expanded(
                child: Text(
                  label,
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: foreground,
                  ),
                ),
              ),
              Text(
                selected ? 'Selected' : (available ? 'Open' : 'Booked'),
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: foreground,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
