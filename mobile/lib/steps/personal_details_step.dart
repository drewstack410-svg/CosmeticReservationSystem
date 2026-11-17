import 'package:flutter/material.dart';

class PersonalDetailsStep extends StatefulWidget {
  final GlobalKey<FormState> formKey;
  final TextEditingController dobController;
  final ValueChanged<String>? onGenderChanged;
  final String? initialGender;

  const PersonalDetailsStep({
    required this.formKey,
    required this.dobController,
    this.onGenderChanged,
    this.initialGender,
    super.key,
  });

  @override
  State<PersonalDetailsStep> createState() => _PersonalDetailsStepState();
}

class _PersonalDetailsStepState extends State<PersonalDetailsStep> {
  String? _selectedGender;
  final List<String> _genders = ['Male', 'Female', 'Other'];

  @override
  void initState() {
    super.initState();
    _selectedGender = widget.initialGender;
  }

  Future<void> _selectDate(BuildContext context) async {
    final pickedDate = await showDatePicker(
      context: context,
      initialDate: DateTime(2000, 1, 1),
      firstDate: DateTime(1900),
      lastDate: DateTime.now(),
    );

    if (pickedDate != null) {
      widget.dobController.text = "${pickedDate.toLocal()}".split(' ')[0];
      setState(() {});
    }
  }

  String? _validateDOB(String? value) {
    if (value == null || value.isEmpty) return 'Please select your date of birth';
    return null;
  }

  String? _validateGender(String? value) {
    if (value == null || value.isEmpty) return 'Please select your gender';
    return null;
  }

  @override
  Widget build(BuildContext context) {
    return Form(
      key: widget.formKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          TextFormField(
            controller: widget.dobController,
            readOnly: true,
            decoration: InputDecoration(
              labelText: 'Date of Birth',
              prefixIcon: const Icon(Icons.calendar_today),
              border: const OutlineInputBorder(),
              suffixIcon: IconButton(
                icon: const Icon(Icons.arrow_drop_down),
                onPressed: () => _selectDate(context),
              ),
            ),
            validator: _validateDOB,
          ),
          const SizedBox(height: 16),
          DropdownButtonFormField<String>(
            value: _selectedGender,
            items: _genders
                .map((gender) => DropdownMenuItem(
                      value: gender,
                      child: Text(gender),
                    ))
                .toList(),
            onChanged: (value) {
              setState(() {
                _selectedGender = value;
              });
              if (value != null) widget.onGenderChanged?.call(value);
            },
            decoration: const InputDecoration(
              labelText: 'Gender',
              prefixIcon: Icon(Icons.person),
              border: OutlineInputBorder(),
            ),
            validator: _validateGender,
          ),
        ],
      ),
    );
  }
}
