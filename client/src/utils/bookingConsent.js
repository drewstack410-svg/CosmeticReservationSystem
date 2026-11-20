export const HEALTH_QUESTIONS = [
  { id: 'asthma', label: 'Asthma' },
  { id: 'allergy', label: 'Allergy' },
  { id: 'heart', label: 'Heart condition' },
  { id: 'diabetes', label: 'Diabetes' },
  { id: 'pregnant', label: 'Pregnant or breastfeeding' },
  { id: 'skin', label: 'Skin condition' },
  { id: 'medication', label: 'Taking medication' },
  { id: 'surgery', label: 'Recent surgery or procedure' },
];

export const WAIVER_TEXT = 'I understand that aesthetic procedures can cause redness, swelling, or other reactions. I have disclosed my health conditions and I consent to treatment. I release Cosmetic Reservation System from claims arising from a procedure I agreed to, except where caused by the clinic’s negligence.';

export const POLICY_TEXT = 'Reservation fees are non-refundable and hold the appointment. A missed visit is not refunded. Any remaining balance is payable at the clinic. The clinic may postpone or refuse a procedure when a disclosed condition makes it unsafe.';

export function emptyHealthAnswers() {
  return Object.fromEntries(HEALTH_QUESTIONS.map((question) => [
    question.id,
    { answer: '', details: '' },
  ]));
}

export function needsHealthQuestionnaire(user) {
  const saved = user?.healthQuestionnaire;
  if (!saved || saved.completed !== true || !Array.isArray(saved.answers)) return true;
  return HEALTH_QUESTIONS.some((question) => {
    const match = saved.answers.find((item) => item?.id === question.id);
    const answer = String(match?.answer || '').toLowerCase();
    if (answer !== 'yes' && answer !== 'no') return true;
    if (answer === 'yes' && !String(match?.details || '').trim()) return true;
    return false;
  });
}

export function healthQuestionnairePayload(answers) {
  return {
    answers: HEALTH_QUESTIONS.map((question) => ({
      id: question.id,
      answer: answers?.[question.id]?.answer || '',
      details: answers?.[question.id]?.details || '',
    })),
  };
}

export function healthQuestionnaireError(answers) {
  const missing = HEALTH_QUESTIONS.find((question) => {
    const answer = answers?.[question.id]?.answer;
    return answer !== 'yes' && answer !== 'no';
  });
  if (missing) return `Check yes or no for ${missing.label}.`;
  const needsDetail = HEALTH_QUESTIONS.find((question) => (
    answers?.[question.id]?.answer === 'yes'
    && !String(answers?.[question.id]?.details || '').trim()
  ));
  if (needsDetail) return `Fill in details for ${needsDetail.label}.`;
  return '';
}
