const serviceTypeModel = require('../models/serviceType');

async function list(req, res) {
  try {
    const types = await serviceTypeModel.findAll();
    res.json({ success: true, data: types });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

async function create(req, res) {
  try {
    const type = await serviceTypeModel.add(req.body);
    res.status(201).json({ success: true, data: type });
  } catch (err) {
    const status = /required|already exists|less than/i.test(err.message) ? 400 : 500;
    res.status(status).json({ success: false, error: err.message });
  }
}

async function update(req, res) {
  try {
    const type = await serviceTypeModel.update(req.params.id, req.body);
    if (!type) {
      return res.status(404).json({ success: false, error: 'Service type not found' });
    }
    res.json({ success: true, data: type });
  } catch (err) {
    const status = /required|already exists|less than/i.test(err.message) ? 400 : 500;
    res.status(status).json({ success: false, error: err.message });
  }
}

async function remove(req, res) {
  try {
    const deleted = await serviceTypeModel.remove(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Service type not found' });
    }
    res.json({ success: true, message: 'Service type deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = {
  list,
  create,
  update,
  remove,
};
