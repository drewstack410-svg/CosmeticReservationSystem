import 'package:flutter/material.dart';
import 'package:firebase_storage/firebase_storage.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'dart:io';
import 'package:path/path.dart' as path;
import '../screens/dashboard.dart';
import '../theme/app_palette.dart';

class BookingSummaryDialog extends StatefulWidget {
  final String doctor;
  final String date;
  final String timeSlot;
  final String service;
  final String email;
  final double totalAmount;
  final String paymentMethod;
  final String? cardNumber;
  final String? expiry;
  final String? cvv;
  final String? userName;
  final File? receiptFile;
  final String userUid;

  const BookingSummaryDialog({
    Key? key,
    required this.doctor,
    required this.date,
    required this.timeSlot,
    required this.service,
    required this.email,
    required this.totalAmount,
    required this.paymentMethod,
    this.cardNumber,
    this.expiry,
    this.cvv,
    this.userName,
    this.receiptFile,
    required this.userUid,
  }) : super(key: key);

  @override
  _BookingSummaryDialogState createState() => _BookingSummaryDialogState();
}

class _BookingSummaryDialogState extends State<BookingSummaryDialog> {
  bool termsAccepted = false;
  bool _isUploading = false;

  Future<String?> uploadReceiptToFirebase(BuildContext context) async {
    try {
      final filename = path.basename(widget.receiptFile!.path);
      final storageRef = FirebaseStorage.instance
          .ref()
          .child('receipts/${widget.email}_${DateTime.now().millisecondsSinceEpoch}_$filename');
      final uploadTask = await storageRef.putFile(widget.receiptFile!);
      final downloadUrl = await uploadTask.ref.getDownloadURL();
      return downloadUrl;
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text("Upload failed: $e")),
      );
      return null;
    }
  }

  Future<void> saveBookingToFirestore(String? receiptUrl) async {
    final bookingData = <String, dynamic>{
      'doctor': widget.doctor,
      'date': widget.date,
      'timeSlot': widget.timeSlot,
      'service': widget.service,
      'email': widget.email,
      'name': widget.userName,
      'totalAmount': widget.totalAmount,
      'paymentMethod': widget.paymentMethod,
      'createdAt': FieldValue.serverTimestamp(),
      'confirmed': false,
    };

    if (widget.cardNumber != null) bookingData['cardNumber'] = widget.cardNumber;
    if (widget.expiry != null) bookingData['cardExpiry'] = widget.expiry;
    if (widget.cvv != null) bookingData['cardCVV'] = widget.cvv;
    if (receiptUrl != null) bookingData['paymentProof'] = receiptUrl;

    await FirebaseFirestore.instance.collection('appointments').add(bookingData);
  }

  void confirmBooking(BuildContext context) async {
    if (!termsAccepted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Please accept the Terms and Conditions.")),
      );
      return;
    }

    String? receiptUrl;

    try {
      setState(() {
        _isUploading = true;
      });

      if (widget.paymentMethod == 'GCash') {
        if (widget.receiptFile == null) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text("No receipt file to upload.")),
          );
          setState(() {
            _isUploading = false;
          });
          return;
        }

        receiptUrl = await uploadReceiptToFirebase(context);
        if (receiptUrl == null) {
          setState(() {
            _isUploading = false;
          });
          return;
        }
      }

      await saveBookingToFirestore(receiptUrl);

      setState(() {
        _isUploading = false;
      });

      Navigator.of(context).pop();

      await showDialog(
        context: context,
        builder: (context) => AlertDialog(
          title: const Text('Booking Request Successful'),
          content: Text(
            'Your booking has been submitted.\nYou will be notified at ${widget.email} once it is confirmed.',
          ),
          actions: [
            ElevatedButton(
              onPressed: () {
                Navigator.of(context).pop();
                Navigator.of(context).pushReplacement(
                  MaterialPageRoute(
                    builder: (context) => DashboardPage(
                      userUid: widget.userUid,
                      initialIndex: 1,
                    ),
                  ),
                );
              },
              child: const Text('OK'),
            ),
          ],
        ),
      );
    } catch (e) {
      setState(() {
        _isUploading = false;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text("Failed to save booking: $e")),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      insetPadding: const EdgeInsets.all(20),
      child: SizedBox(
        width: 400,
        height: 700,
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Booking Summary',
                style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 20),
              Expanded(
                child: SingleChildScrollView(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        widget.doctor.trim().isEmpty
                            ? 'Specialist: to be assigned'
                            : 'Doctor: ${widget.doctor}',
                      ),
                      Text("Date: ${widget.date}"),
                      Text("Time Slot: ${widget.timeSlot}"),
                      Text("Service: ${widget.service}"),
                      Text("Email: ${widget.email}"),
                      Text("Name: ${widget.userName}"),
                      Text("Total: ₱${widget.totalAmount.toStringAsFixed(2)}"),
                      const SizedBox(height: 10),
                      Text("Payment Method: ${widget.paymentMethod}"),
                      if (widget.paymentMethod == 'Credit/Debit Card') ...[
                        Text("Card Number: ${widget.cardNumber}"),
                        Text("Expiry: ${widget.expiry}"),
                        Text("CVV: ${widget.cvv}"),
                      ],
                      if (widget.paymentMethod == 'GCash' &&
                          widget.receiptFile != null) ...[
                        const SizedBox(height: 10),
                        const Text("GCash Receipt Selected:"),
                        const SizedBox(height: 10),
                        Center(
                          child: Image.file(
                            widget.receiptFile!,
                            width: 200,
                            height: 200,
                            fit: BoxFit.contain,
                          ),
                        ),
                      ],
                      const SizedBox(height: 20),
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          border: Border.all(color: livePalette.error),
                          color: livePalette.error.withValues(alpha: 0.08),
                        ),
                        child: Text(
                          "Note: The payment is non-refundable. You may only reschedule your appointment.",
                          style: TextStyle(
                            color: livePalette.error,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Checkbox(
                            value: termsAccepted,
                            onChanged: (val) {
                              setState(() {
                                termsAccepted = val ?? false;
                              });
                            },
                            activeColor: livePalette.primary,
                          ),
                          Expanded(
                            child: Text(
                              "I accept the Terms and Conditions",
                              style: TextStyle(color: livePalette.text),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 20),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  TextButton(
                    onPressed: _isUploading ? null : () => Navigator.of(context).pop(),
                    child: const Text('Cancel'),
                  ),
                  const SizedBox(width: 8),
                  ElevatedButton(
                    onPressed: (!termsAccepted || _isUploading)
                        ? null
                        : () => confirmBooking(context),
                    child: _isUploading
                        ? SizedBox(
                            width: 20,
                            height: 20,
                            child: CircularProgressIndicator(
                              color: livePalette.primaryContrast,
                              strokeWidth: 2.5,
                            ),
                          )
                        : const Text('Confirm'),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
