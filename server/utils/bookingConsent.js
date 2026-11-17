const HEALTH_QUESTIONS = [
  { id: 'asthma', label: 'Asthma' },
  { id: 'allergy', label: 'Allergy' },
  { id: 'heart', label: 'Heart condition' },
  { id: 'diabetes', label: 'Diabetes' },
  { id: 'pregnant', label: 'Pregnant or breastfeeding' },
  { id: 'skin', label: 'Skin condition' },
  { id: 'medication', label: 'Taking medication' },
  { id: 'surgery', label: 'Recent surgery or procedure' },
];

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function needsHealthQuestionnaire(user) {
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

function normalizeHealthQuestionnaire(input) {
  const rawAnswers = Array.isArray(input?.answers)
    ? input.answers
    : (Array.isArray(input) ? input : []);
  const byId = new Map(rawAnswers.map((item) => [String(item?.id || ''), item]));

  const answers = HEALTH_QUESTIONS.map((question) => {
    const item = byId.get(question.id) || {};
    const answer = String(item.answer || '').trim().toLowerCase();
    if (answer !== 'yes' && answer !== 'no') {
      throw badRequest(`Answer the health question: ${question.label}`);
    }
    const details = String(item.details || '').trim().slice(0, 500);
    if (answer === 'yes' && !details) {
      throw badRequest(`Add details for ${question.label}`);
    }
    return {
      id: question.id,
      label: question.label,
      answer,
      details: answer === 'yes' ? details : '',
    };
  });

  return {
    completed: true,
    completedAt: new Date().toISOString(),
    answers,
  };
}

function assertWaiverAndPolicy(booking) {
  if (booking?.waiverAccepted !== true || booking?.policyAccepted !== true) {
    throw badRequest('Accept the waiver and clinic policy before booking');
  }
}

module.exports = {
  HEALTH_QUESTIONS,
  needsHealthQuestionnaire,
  normalizeHealthQuestionnaire,
  assertWaiverAndPolicy,
};
