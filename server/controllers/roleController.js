/**
 * Role controller
 * Handles HTTP logic for role routes (Firestore-backed)
 */

const roleModel = require('../models/role');
const userModel = require('../models/user');

/**
 * GET /api/roles - List all roles
 */
async function getAll(req, res) {
  try {
    const roles = await roleModel.findAll();
    res.json({ success: true, data: roles });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/**
 * GET /api/roles/:id - Get one role by key (document ID)
 */
async function getById(req, res) {
  try {
    const role = await roleModel.findById(req.params.id);
    if (!role) {
      return res.status(404).json({ success: false, error: 'Role not found' });
    }
    res.json({ success: true, data: role });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/**
 * POST /api/roles - Create a role
 * Expected body: { label | name, description?, permissions? }
 */
async function create(req, res) {
  try {
    const label = String(req.body.label || req.body.name || '').trim();

    if (!label) {
      return res.status(400).json({ success: false, error: 'name is required' });
    }

    const normalizedKey = await roleModel.resolveUniqueKey(label);
    if (!normalizedKey) {
      return res.status(400).json({ success: false, error: 'name must contain valid characters' });
    }

    const role = await roleModel.add({
      key: normalizedKey,
      label,
      description: req.body.description,
      permissions: req.body.permissions,
    });

    res.status(201).json({ success: true, data: role });
  } catch (err) {
    const status = err.message.includes('already exists') ? 409 : 500;
    res.status(status).json({ success: false, error: err.message });
  }
}

/**
 * PUT /api/roles/:id - Update a role
 */
async function update(req, res) {
  try {
    const role = await roleModel.update(req.params.id, req.body);
    if (!role) {
      return res.status(404).json({ success: false, error: 'Role not found' });
    }
    res.json({ success: true, data: role });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/**
 * DELETE /api/roles/:id - Delete a role
 */
async function remove(req, res) {
  try {
    const roleId = req.params.id;
    const role = await roleModel.findById(roleId);
    if (!role) {
      return res.status(404).json({ success: false, error: 'Role not found' });
    }

    const users = await userModel.findAll();
    const inUse = users.some((user) => user.role === role.key || user.role === roleId);
    if (inUse) {
      return res.status(409).json({
        success: false,
        error: 'Cannot delete a role that is assigned to users',
      });
    }

    const deleted = await roleModel.remove(roleId);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Role not found' });
    }
    res.json({ success: true, message: 'Role deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = {
  getAll,
  getById,
  create,
  update,
  remove,
};
