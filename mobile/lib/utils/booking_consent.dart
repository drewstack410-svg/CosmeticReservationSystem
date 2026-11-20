class HealthQuestion {
  const HealthQuestion(this.id, this.label);

  final String id;
  final String label;
}

const healthQuestions = <HealthQuestion>[
  HealthQuestion('asthma', 'Asthma'),
  HealthQuestion('allergy', 'Allergy'),
  HealthQuestion('heart', 'Heart condition'),
  HealthQuestion('diabetes', 'Diabetes'),
  HealthQuestion('pregnant', 'Pregnant or breastfeeding'),
  HealthQuestion('skin', 'Skin condition'),
  HealthQuestion('medication', 'Taking medication'),
  HealthQuestion('surgery', 'Recent surgery or procedure'),
];

const waiverText =
    'I understand that aesthetic procedures can cause redness, swelling, or other reactions. '
    'I have disclosed my health conditions and I consent to treatment. I release Cosmetic Reservation System '
    'from claims arising from a procedure I agreed to, except where caused by the clinic’s negligence.';

const policyText =
    'Reservation fees are non-refundable and hold the appointment. A missed visit is not refunded. '
    'Any remaining balance is payable at the clinic. The clinic may postpone or refuse a procedure '
    'when a disclosed condition makes it unsafe.';

bool needsHealthQuestionnaire(Map<String, dynamic>? user) {
  final saved = user?['healthQuestionnaire'];
  if (saved is! Map || saved['completed'] != true || saved['answers'] is! List) {
    return true;
  }
  final answers = saved['answers'] as List;
  for (final question in healthQuestions) {
    Map<String, dynamic>? match;
    for (final item in answers) {
      if (item is Map && item['id']?.toString() == question.id) {
        match = Map<String, dynamic>.from(item);
        break;
      }
    }
    final answer = match?['answer']?.toString().toLowerCase() ?? '';
    if (answer != 'yes' && answer != 'no') return true;
    if (answer == 'yes' && (match?['details']?.toString().trim().isEmpty ?? true)) {
      return true;
    }
  }
  return false;
}

String? healthQuestionnaireError(Map<String, Map<String, String>> answers) {
  for (final question in healthQuestions) {
    final current = answers[question.id];
    final answer = current?['answer'] ?? '';
    if (answer != 'yes' && answer != 'no') {
      return 'Check yes or no for ${question.label}.';
    }
    if (answer == 'yes' && (current?['details'] ?? '').trim().isEmpty) {
      return 'Fill in details for ${question.label}.';
    }
  }
  return null;
}

Map<String, dynamic> healthQuestionnairePayload(
  Map<String, Map<String, String>> answers,
) {
  return {
    'answers': [
      for (final question in healthQuestions)
        {
          'id': question.id,
          'answer': answers[question.id]?['answer'] ?? '',
          'details': answers[question.id]?['details'] ?? '',
        },
    ],
  };
}
