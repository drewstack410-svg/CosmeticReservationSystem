import 'package:flutter/material.dart';

import '../theme/app_palette.dart';
import '../utils/vip_discount.dart';
import 'vip_payment_page.dart';

class VipApplyPage extends StatelessWidget {
  const VipApplyPage({
    super.key,
    required this.userUid,
    required this.vipFee,
  });

  final String userUid;
  final double vipFee;

  String get _feeLabel {
    return '₱${vipFee.toStringAsFixed(vipFee.truncateToDouble() == vipFee ? 0 : 2)}';
  }

  Future<void> _goToPayment(BuildContext context) async {
    final joined = await Navigator.of(context).push<bool>(
      MaterialPageRoute(
        builder: (_) => VipPaymentPage(
          userUid: userUid,
          vipFee: vipFee,
        ),
      ),
    );
    if (joined == true && context.mounted) {
      Navigator.of(context).pop(true);
    }
  }

  Widget _benefit(IconData icon, String title, String body) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: const Color(0xFFFFC107).withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(icon, color: const Color(0xFFB8860B), size: 22),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 14,
                    color: livePalette.text,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  body,
                  style: TextStyle(
                    fontSize: 13,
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

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: livePalette.background,
      appBar: AppBar(
        title: const Text('VIP membership'),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Divider(height: 1, color: livePalette.navbarBorder),
        ),
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
          children: [
            DecoratedBox(
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [Color(0xFF1A1A2E), Color(0xFF2D1F0F)],
                ),
                borderRadius: BorderRadius.circular(16),
              ),
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'POSE VIP',
                      style: TextStyle(
                        color: Color(0xFFFFC107),
                        fontWeight: FontWeight.w800,
                        fontSize: 13,
                        letterSpacing: 1.2,
                      ),
                    ),
                    const SizedBox(height: 8),
                    const Text(
                      'Unlock member pricing and recognition at the clinic.',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 20,
                        fontWeight: FontWeight.w700,
                        height: 1.25,
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text(
                      'One-time fee · $_feeLabel',
                      style: const TextStyle(
                        color: Color(0xFFCBD5E1),
                        fontSize: 14,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 20),
            Text(
              'Benefits',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w700,
                color: livePalette.text,
              ),
            ),
            const SizedBox(height: 12),
            _benefit(
              Icons.savings_outlined,
              '₱${vipDiscountAmount.toStringAsFixed(0)} off bookings',
              'VIP clients get a fixed ₱${vipDiscountAmount.toStringAsFixed(0)} discount on Point of Sale and app reservations.',
            ),
            _benefit(
              Icons.badge_outlined,
              'VIP client status',
              'Your profile is marked VIP so the clinic team recognizes your membership.',
            ),
            _benefit(
              Icons.workspace_premium_outlined,
              'Member priority',
              'Enjoy the same trusted care with membership perks reserved for VIP clients.',
            ),
          ],
        ),
      ),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
          child: FilledButton(
            onPressed: () => _goToPayment(context),
            style: FilledButton.styleFrom(
              backgroundColor: const Color(0xFFFFC107),
              foregroundColor: const Color(0xFF1A1A2E),
              padding: const EdgeInsets.symmetric(vertical: 14),
            ),
            child: Text(
              'Pay $_feeLabel & join VIP',
              style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
            ),
          ),
        ),
      ),
    );
  }
}
