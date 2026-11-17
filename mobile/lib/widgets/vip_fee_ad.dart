import 'package:flutter/material.dart';

import '../api/company_api.dart';
import '../api/users_api.dart';
import '../screens/vip_apply_page.dart';

class VipFeeAd extends StatefulWidget {
  const VipFeeAd({super.key, required this.userUid});

  final String userUid;

  @override
  State<VipFeeAd> createState() => _VipFeeAdState();
}

class _VipFeeAdState extends State<VipFeeAd> {
  double? _fee;
  bool _isVip = false;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final results = await Future.wait([
        fetchCompany(),
        fetchUser(widget.userUid),
      ]);
      final company = results[0] as Map<String, dynamic>?;
      final user = results[1] as Map<String, dynamic>?;
      final profile = company?['profile'];
      final amount = profile is Map
          ? num.tryParse('${profile['vipFee']}')?.toDouble()
          : null;
      if (!mounted) return;
      setState(() {
        _fee = amount != null && amount > 0 ? amount : null;
        _isVip = isVipUser(user);
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _fee = null;
        _isVip = false;
        _loading = false;
      });
    }
  }

  String _formatFee(double amount) {
    return '₱${amount.toStringAsFixed(amount.truncateToDouble() == amount ? 0 : 2)}';
  }

  Future<void> _openApply() async {
    final fee = _fee;
    if (fee == null) return;
    final joined = await Navigator.of(context).push<bool>(
      MaterialPageRoute(
        builder: (_) => VipApplyPage(
          userUid: widget.userUid,
          vipFee: fee,
        ),
      ),
    );
    if (joined == true && mounted) {
      setState(() => _isVip = true);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading || _fee == null || _isVip) return const SizedBox.shrink();

    final label = _formatFee(_fee!);

    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: DecoratedBox(
        decoration: BoxDecoration(
          gradient: const LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Color(0xFF1A1A2E), Color(0xFF2D1F0F)],
          ),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: const Color(0xFFD4A017).withValues(alpha: 0.55)),
        ),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(14, 14, 14, 14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: const Color(0xFFD4A017).withValues(alpha: 0.2),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(
                      Icons.workspace_premium_rounded,
                      color: Color(0xFFFFC107),
                      size: 22,
                    ),
                  ),
                  const SizedBox(width: 12),
                  const Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Become a VIP',
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w700,
                            color: Colors.white,
                          ),
                        ),
                        SizedBox(height: 2),
                        Text(
                          '₱100 off bookings · member perks',
                          style: TextStyle(
                            fontSize: 12,
                            height: 1.3,
                            color: Color(0xFFCBD5E1),
                          ),
                        ),
                      ],
                    ),
                  ),
                  Text(
                    label,
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFFFFC107),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: _openApply,
                  style: FilledButton.styleFrom(
                    backgroundColor: const Color(0xFFFFC107),
                    foregroundColor: const Color(0xFF1A1A2E),
                    padding: const EdgeInsets.symmetric(vertical: 11),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(10),
                    ),
                  ),
                  child: const Text(
                    'Apply',
                    style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
