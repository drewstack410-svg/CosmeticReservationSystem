/**
 * Match doctors to selected services by specialty.
 * A doctor must cover every selected service's specialty.
 */

function doctorCoversSpecialty(doctor, specialtyRaw) {
  const specialty = String(specialtyRaw || '').trim().toLowerCase();
  if (!specialty) return false;
  const specialties = Array.isArray(doctor?.specialties)
    ? doctor.specialties.map((item) => String(item || '').trim().toLowerCase()).filter(Boolean)
    : [];
  return specialties.includes(specialty);
}

function doctorMatchesAssignedService(doctor, service) {
  const assignedId = String(service?.assignedDoctorId || '').trim();
  const assignedName = String(service?.assignedDoctorName || '').trim().toLowerCase();
  if (!assignedId && !assignedName) return null;
  const doctorId = String(doctor?.id || '').trim();
  const doctorName = String(doctor?.name || '').trim().toLowerCase();
  if (assignedId && doctorId && assignedId === doctorId) return true;
  if (assignedName && doctorName && assignedName === doctorName) return true;
  return false;
}

export function doctorMatchesServices(doctor, selectedServices) {
  if (!Array.isArray(selectedServices) || !selectedServices.length) return false;
  return selectedServices.every((service) => doctorCoversSpecialty(doctor, service?.specialty));
}

/**
 * POS matching: prefer the doctor assigned on each service.
 * Services without an assigned doctor fall back to specialty match.
 */
export function doctorMatchesServicesForPos(doctor, selectedServices) {
  if (!Array.isArray(selectedServices) || !selectedServices.length) return false;
  return selectedServices.every((service) => {
    const assignedMatch = doctorMatchesAssignedService(doctor, service);
    if (assignedMatch != null) return assignedMatch;
    return doctorCoversSpecialty(doctor, service?.specialty);
  });
}

export function parseAppointmentServiceNames(serviceField) {
  return String(serviceField || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

export function resolveAppointmentServices(services, serviceField) {
  const names = parseAppointmentServiceNames(serviceField);
  if (!names.length || !Array.isArray(services)) return [];
  return names.map((name) => {
    const match = services.find(
      (service) => String(service?.name || '').trim().toLowerCase() === name.toLowerCase(),
    );
    return match || { name, specialty: '' };
  });
}

export function doctorOptionKey(doctor) {
  return String(doctor?.id || doctor?.name || '').trim();
}
