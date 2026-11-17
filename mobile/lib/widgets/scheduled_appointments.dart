import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';

import '../theme/app_palette.dart';

class ScheduledAppointments extends StatelessWidget {
  final String userEmail;

  const ScheduledAppointments({Key? key, required this.userEmail}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final appointmentsQuery = FirebaseFirestore.instance
        .collection('appointments')
        .where('email', isEqualTo: userEmail)
        .where('confirmed', isEqualTo: true)  // Filter confirmed only
        .orderBy('date', descending: true)
        .orderBy('timeSlot', descending: true);

    return StreamBuilder<QuerySnapshot>(
      stream: appointmentsQuery.snapshots(),
      builder: (context, snapshot) {
        if (!snapshot.hasData) return Center(child: CircularProgressIndicator());

        final docs = snapshot.data!.docs;
        if (docs.isEmpty) return Text("No appointments found.");

        return ListView.builder(
          itemCount: docs.length,
          itemBuilder: (context, index) {
            final data = docs[index].data() as Map<String, dynamic>;
            return Container(
              margin: const EdgeInsets.symmetric(vertical: 6),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: livePalette.paper,
                borderRadius: BorderRadius.zero,
                border: Border.all(color: livePalette.border),
              ),
              child: Row(
                children: [
                  CircleAvatar(
                    backgroundColor: livePalette.navHover,
                    child: Icon(Icons.person, color: livePalette.navbarText),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          data['date'] ?? '',
                          style: TextStyle(
                            fontWeight: FontWeight.bold,
                            color: livePalette.text,
                          ),
                        ),
                        Text(
                          data['service'] ?? '',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                            color: livePalette.text,
                          ),
                        ),
                        Text(
                          data['doctor'] ?? '',
                          style: TextStyle(color: livePalette.textMuted),
                        ),
                      ],
                    ),
                  ),
                  Text(
                    data['timeSlot'] ?? '',
                    style: TextStyle(
                      fontWeight: FontWeight.w600,
                      color: livePalette.navbarTextActive,
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }
}
