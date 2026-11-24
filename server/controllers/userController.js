/**
 * User controller
 * Handles HTTP logic for user routes (Firestore-backed)
 */

const userModel = require('../models/user');
const roleModel = require('../models/role');
const authUserService = require('../services/authUserService');
const signupVerificationOtpService = require('../services/signupVerificationOtpService');
const { isCapstone } = require('../config/capstone');
const { isAdminRole, isCustomerRole, normalizeRole } = require('../middleware/requireRole');

function isDoctorRole(role) {
  return String(role || '').trim().toLowerCase() === 'doctor';
}

function toClientUser(user) {
  if (!user || typeof user !== 'object') return user;
  const copy = { ...user };
  delete copy.fcmTokens;
  return copy;
}

function toPublicDoctor(doctor) {
  return {
    id: doctor.id,
    name: userModel.formatUserName(doctor),
    displayName: doctor.displayName || '',
    firstName: doctor.firstName || '',
    middleName: doctor.middleName || '',
    lastName: doctor.lastName || '',
    role: doctor.role || 'doctor',
    specialties: userModel.normalizeSpecialties(doctor),
    photoURL: doctor.photoURL || '',
    imageUrl: doctor.photoURL || '',
    availability: doctor.availability || null,
    showOnLandingPage: Boolean(doctor.showOnLandingPage),
    landingDescription: doctor.landingDescription || '',
  };
}

const SELF_UPDATE_FIELDS = [
  'displayName',
  'firstName',
  'middleName',
  'lastName',
  'gender',
  'birthDate',
  'photoURL',
  'addresses',
  'address',
  'phoneNumber',
  'allergies',
  'medications',
  'medicalHistory',
  'healthAttachments',
  'healthQuestionnaire',
  'clientRemarks',
  'email',
];

const STAFF_UPDATE_FIELDS = [
  ...SELF_UPDATE_FIELDS,
  'specialties',
  'showOnLandingPage',
  'landingDescription',
  'availability',
  'isVip',
  'clientRemarks',
  'doctorRemarks',
  'role',
];

function pickUserUpdate(req, existing) {
  const requesterRole = normalizeRole(req.userProfile?.role);
  const isAdmin = isAdminRole(requesterRole);
  const isStaff = !isCustomerRole(requesterRole) && Boolean(req.userProfile);
  const isSelf = Boolean(req.userId && req.userId === existing.id);

  if (!isSelf && !isStaff) {
    const error = new Error('Not authorized to update this user');
    error.statusCode = 403;
    throw error;
  }

  const source = req.body && typeof req.body === 'object' ? req.body : {};
  const allowed = new Set(isStaff ? STAFF_UPDATE_FIELDS : SELF_UPDATE_FIELDS);
  if (!isStaff) {
    allowed.delete('email');
  }
  const payload = {};
  allowed.forEach((key) => {
    if (source[key] !== undefined) payload[key] = source[key];
  });

  if (payload.role != null) {
    const nextRole = normalizeRole(payload.role);
    const currentRole = normalizeRole(existing.role);
    if (nextRole !== currentRole) {
      if (!isStaff) {
        delete payload.role;
      } else if ((nextRole === 'admin' || currentRole === 'admin') && !isAdmin) {
        const error = new Error('Only an admin can change the admin role');
        error.statusCode = 403;
        throw error;
      }
    }
  }

  return payload;
}

/**
 * GET /api/users/landing-team - Public team members for the landing page
 */
async function getLandingTeam(req, res) {
  try {
    const [users, roles] = await Promise.all([
      userModel.findLandingTeam(),
      roleModel.findAll(),
    ]);
    const roleLabelByKey = Object.fromEntries(
      roles.map((role) => [role.key, role.label || role.key]),
    );

    const data = users.map((user) => {
      const specialties = userModel.normalizeSpecialties(user);
      return {
        id: user.id,
        name: userModel.formatUserName(user),
        role: user.role === 'doctor' && specialties.length
          ? userModel.formatSpecialtiesLabel(specialties)
          : (roleLabelByKey[user.role] || user.role || 'Staff'),
        description: user.landingDescription || '',
        photoURL: user.photoURL || '',
      };
    });

    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/**
 * GET /api/users/doctors - Doctor accounts for mobile booking (optional ?specialty=)
 */
async function getDoctors(req, res) {
  try {
    const doctors = await userModel.findDoctors({
      specialty: req.query.specialty,
    });

    const data = doctors.map((doctor) => toPublicDoctor(doctor));

    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/**
 * GET /api/users/doctor-specialties - Unique specialties from doctor accounts
 */
async function getDoctorSpecialties(req, res) {
  try {
    const specialties = await userModel.findDoctorSpecialties();
    res.json({ success: true, data: specialties });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/**
 * GET /api/users - List all users
 */
async function getAll(req, res) {
  try {
    const users = await userModel.findAll();
    res.json({ success: true, data: users.map(toClientUser) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/**
 * GET /api/users/:id - Get one user by UID (document ID)
 */
async function getById(req, res) {
  try {
    const user = await userModel.findByUid(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const isSelf = Boolean(req.userId && req.userId === user.id);
    const isStaff = Boolean(req.userProfile) && !isCustomerRole(req.userProfile.role);
    if (!isSelf && !isStaff) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to view this user',
        code: 'forbidden',
      });
    }

    res.json({ success: true, data: toClientUser(user) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/**
 * POST /api/users - Create a user
 * Expected body: { email, password?, uid?, displayName?, firstName?, middleName?, lastName?, role?, photoURL? }
 */
async function create(req, res) {
  try {
    const { uid, email, password } = req.body;

    if (!email || !String(email).trim()) {
      return res
        .status(400)
        .json({ success: false, error: 'email is required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existingEmail = await userModel.findByEmail(normalizedEmail);
    if (existingEmail) {
      return res
        .status(409)
        .json({ success: false, error: 'User with this email already exists' });
    }

    const displayName =
      req.body.displayName ||
      [req.body.firstName, req.body.lastName].filter(Boolean).join(' ').trim() ||
      '';

    let resolvedUid = uid || null;
    // Capstone doctors are clinic profiles only — they do not get a login.
    const capstoneDoctorProfile = isCapstone() && isDoctorRole(req.body.role) && !uid;

    if (password && !capstoneDoctorProfile) {
      if (String(password).length < 6) {
        return res.status(400).json({
          success: false,
          error: 'Password must be at least 6 characters',
        });
      }

      resolvedUid = await authUserService.createAuthUser({
        email: normalizedEmail,
        password: String(password),
        displayName,
        photoURL: req.body.photoURL,
      });
    } else if (capstoneDoctorProfile) {
      resolvedUid = null;
    } else if (!resolvedUid) {
      return res.status(400).json({
        success: false,
        error: 'password is required',
      });
    } else {
      const existing = await userModel.findByUid(resolvedUid);
      if (existing) {
        return res
          .status(409)
          .json({ success: false, error: 'User with this uid already exists' });
      }
    }

    const isSelfRegistration = Boolean(resolvedUid && resolvedUid === req.userId);
    const requesterIsAdmin = isAdminRole(req.userProfile?.role);

    if (isSelfRegistration && !requesterIsAdmin) {
      req.body.role = 'customer';
      req.body.isVip = false;
      req.body.showOnLandingPage = false;
    }

    if (isSelfRegistration) {
      const consumed = await signupVerificationOtpService.consumeVerified(normalizedEmail);
      if (!consumed) {
        return res.status(400).json({
          success: false,
          error: 'Verify your email with the code we sent before creating an account.',
        });
      }
    }

    const user = await userModel.add({
      uid: resolvedUid,
      email: normalizedEmail,
      displayName,
      firstName: req.body.firstName,
      middleName: req.body.middleName,
      lastName: req.body.lastName,
      gender: req.body.gender,
      birthDate: req.body.birthDate,
      role: req.body.role,
      specialties: req.body.specialties ?? req.body.specialty,
      photoURL: req.body.photoURL,
      showOnLandingPage: req.body.showOnLandingPage,
      landingDescription: req.body.landingDescription,
      addresses: req.body.addresses,
      allergies: req.body.allergies,
      medications: req.body.medications,
      medicalHistory: req.body.medicalHistory,
      healthAttachments: req.body.healthAttachments,
    });

    if (isSelfRegistration) {
      await authUserService.setEmailVerified(resolvedUid, true);
    }

    res.status(201).json({ success: true, data: toClientUser(user) });
  } catch (err) {
    const status = err.message.includes('already exists') ? 409 : 500;
    res.status(status).json({ success: false, error: err.message });
  }
}

/**
 * PUT /api/users/:id - Update a user
 */
async function update(req, res) {
  try {
    const existing = await userModel.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const payload = pickUserUpdate(req, existing);
    const user = await userModel.update(req.params.id, payload);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const authUid = user.uid || user.id;
    if (authUid) {
      await authUserService.updateAuthUser(authUid, {
        email: payload.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
      });
    }

    res.json({ success: true, data: toClientUser(user) });
  } catch (err) {
    if (err.statusCode === 403) {
      return res.status(403).json({ success: false, error: err.message, code: 'forbidden' });
    }
    res.status(500).json({ success: false, error: err.message });
  }
}

/**
 * DELETE /api/users/:id - Delete a user
 */
async function remove(req, res) {
  try {
    const existing = await userModel.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    if (isAdminRole(existing.role) && !isAdminRole(req.userProfile?.role)) {
      return res.status(403).json({
        success: false,
        error: 'Only an admin can delete an admin account',
        code: 'forbidden',
      });
    }

    if (req.userId && req.userId === existing.id) {
      return res.status(400).json({
        success: false,
        error: 'You cannot delete your own account from this page',
      });
    }

    const authUid = existing.uid || existing.id;
    await authUserService.deleteAuthUser(authUid);

    const deleted = await userModel.remove(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    res.json({ success: true, message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/**
 * POST /api/users/:id/archive - Soft-archive a staff member (disable login, keep record)
 */
async function archive(req, res) {
  try {
    const existing = await userModel.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    if (String(existing.role || '').toLowerCase() === 'customer') {
      return res.status(400).json({
        success: false,
        error: 'Customers cannot be archived from this endpoint',
      });
    }

    if (isAdminRole(existing.role) && !isAdminRole(req.userProfile?.role)) {
      return res.status(403).json({
        success: false,
        error: 'Only an admin can archive an admin account',
        code: 'forbidden',
      });
    }

    if (existing.archived) {
      return res.json({ success: true, data: toClientUser(existing), message: 'User already archived' });
    }

    const authUid = existing.uid || existing.id;
    await authUserService.setAuthUserDisabled(authUid, true);

    const user = await userModel.archive(req.params.id);
    res.json({ success: true, data: toClientUser(user), message: 'User archived' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/**
 * POST /api/users/:id/unarchive - Restore an archived staff member
 */
async function unarchive(req, res) {
  try {
    const existing = await userModel.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    if (isAdminRole(existing.role) && !isAdminRole(req.userProfile?.role)) {
      return res.status(403).json({
        success: false,
        error: 'Only an admin can restore an admin account',
        code: 'forbidden',
      });
    }

    if (!existing.archived) {
      return res.json({ success: true, data: toClientUser(existing), message: 'User is not archived' });
    }

    const authUid = existing.uid || existing.id;
    await authUserService.setAuthUserDisabled(authUid, false);

    const user = await userModel.unarchive(req.params.id);
    res.json({ success: true, data: toClientUser(user), message: 'User restored' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/**
 * POST /api/users/me/fcm-token - Register this device for closed-app alerts
 */
async function registerFcmToken(req, res) {
  try {
    const tokens = await userModel.addFcmToken(req.userId, req.body?.token);
    res.json({ success: true, data: { count: tokens.length } });
  } catch (err) {
    res.status(err.statusCode || 500).json({ success: false, error: err.message });
  }
}

/**
 * POST /api/users/me/fcm-token/remove - Stop alerts on this device
 */
async function unregisterFcmToken(req, res) {
  try {
    await userModel.removeFcmToken(req.userId, req.body?.token);
    res.json({ success: true });
  } catch (err) {
    res.status(err.statusCode || 500).json({ success: false, error: err.message });
  }
}

module.exports = {
  getLandingTeam,
  getDoctors,
  getDoctorSpecialties,
  getAll,
  getById,
  create,
  update,
  remove,
  archive,
  unarchive,
  registerFcmToken,
  unregisterFcmToken,
};
