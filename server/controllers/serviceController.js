/**
 * Service controller — clinic services for mobile booking + admin management
 */

const serviceModel = require('../models/service');
const { attachServiceRatings } = require('../utils/serviceRatings');
const {
  hasActivePromo,
  shouldNotifyPromo,
  normalizePromoPrice,
} = require('../utils/servicePromo');
const { notifyCustomersServicePromo } = require('../services/notificationService');

function queuePromoNotify(payload) {
  notifyCustomersServicePromo(payload).catch((err) => {
    console.warn('Failed to notify clients about service promo:', err.message);
  });
}

function promoNotifyPayload(service) {
  return {
    serviceName: service?.name,
    promoType: service?.promoType,
    promoPrice: service?.promoPrice,
    regularPrice: service?.amount,
    serviceCount: 1,
    serviceNames: [service?.name].filter(Boolean),
  };
}

/** GET /api/services — public list (active services only) */
async function listPublic(req, res) {
  try {
    const services = await serviceModel.findAll({ activeOnly: true });
    const withRatings = await attachServiceRatings(services);
    res.json({ success: true, data: withRatings });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/** GET /api/services/manage — authenticated admin list (includes inactive) */
async function listManage(req, res) {
  try {
    const services = await serviceModel.findAll({ includeArchived: true });
    res.json({ success: true, data: services });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/** GET /api/services/:id */
async function getById(req, res) {
  try {
    const service = await serviceModel.findById(req.params.id);
    if (!service) {
      return res.status(404).json({ success: false, error: 'Service not found' });
    }
    const [withRatings] = await attachServiceRatings([service]);
    res.json({ success: true, data: withRatings || service });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/** POST /api/services */
async function create(req, res) {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) {
      return res.status(400).json({ success: false, error: 'Service name is required' });
    }

    const service = await serviceModel.add(req.body);
    if (shouldNotifyPromo(null, service)) {
      queuePromoNotify(promoNotifyPayload(service));
    }
    res.status(201).json({ success: true, data: service });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/** PUT /api/services/:id */
async function update(req, res) {
  try {
    const before = await serviceModel.findById(req.params.id);
    if (!before) {
      return res.status(404).json({ success: false, error: 'Service not found' });
    }

    const service = await serviceModel.update(req.params.id, req.body);
    if (!service) {
      return res.status(404).json({ success: false, error: 'Service not found' });
    }

    if (shouldNotifyPromo(before, service)) {
      queuePromoNotify(promoNotifyPayload(service));
    }

    res.json({ success: true, data: service });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/**
 * PUT /api/services/promos/bulk
 * Apply one promo to many (or all active) services and notify clients once.
 */
async function bulkApplyPromo(req, res) {
  try {
    const promoType = String(req.body?.promoType || '').trim().slice(0, 80);
    const promoPrice = normalizePromoPrice(req.body?.promoPrice);
    const clearPromo = req.body?.clearPromo === true;

    if (!clearPromo && !promoType && promoPrice == null) {
      return res.status(400).json({
        success: false,
        error: 'Enter a promo type and/or promo price, or clear promos.',
      });
    }

    const rawIds = req.body?.serviceIds;
    const applyAll = rawIds === 'all'
      || rawIds === true
      || (Array.isArray(rawIds) && rawIds.length === 1 && rawIds[0] === 'all');

    const allServices = await serviceModel.findAll({ includeArchived: true });
    let targets = allServices.filter((service) => !service.archived && service.active !== false);

    if (!applyAll) {
      const idSet = new Set(
        (Array.isArray(rawIds) ? rawIds : [])
          .map((id) => String(id || '').trim())
          .filter(Boolean),
      );
      if (idSet.size === 0) {
        return res.status(400).json({
          success: false,
          error: 'Select at least one service, or choose all active services.',
        });
      }
      targets = allServices.filter((service) => idSet.has(String(service.id)));
    }

    if (targets.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No matching services to update.',
      });
    }

    const updated = [];
    for (const service of targets) {
      const next = await serviceModel.update(service.id, {
        ...service,
        promoType: clearPromo ? '' : promoType,
        promoPrice: clearPromo ? null : promoPrice,
      });
      if (next) updated.push(next);
    }

    const notify = req.body?.notify !== false && !clearPromo;
    const withPromo = updated.filter((service) => hasActivePromo(service));
    if (notify && withPromo.length > 0) {
      queuePromoNotify({
        promoType: promoType || withPromo[0].promoType,
        promoPrice: promoPrice != null ? promoPrice : withPromo[0].promoPrice,
        regularPrice: withPromo[0].amount,
        serviceCount: withPromo.length,
        serviceNames: withPromo.map((service) => service.name),
        serviceName: withPromo.length === 1 ? withPromo[0].name : '',
      });
    }

    res.json({
      success: true,
      data: {
        updatedCount: updated.length,
        notified: Boolean(notify && withPromo.length > 0),
        services: updated,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/** POST /api/services/:id/archive — hide from booking; the record is kept */
async function archive(req, res) {
  try {
    const service = await serviceModel.archive(req.params.id);
    if (!service) {
      return res.status(404).json({ success: false, error: 'Service not found' });
    }
    res.json({ success: true, data: service });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/** POST /api/services/:id/unarchive */
async function unarchive(req, res) {
  try {
    const service = await serviceModel.unarchive(req.params.id);
    if (!service) {
      return res.status(404).json({ success: false, error: 'Service not found' });
    }
    res.json({ success: true, data: service });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = {
  listPublic,
  listManage,
  getById,
  create,
  update,
  bulkApplyPromo,
  archive,
  unarchive,
};
