/**
 * Certificate Controller
 * CRUD for cloud certifications stored in S3
 */

const { Certificate } = require('../models');
const { AppError, catchAsync } = require('../middleware/errorHandler');

const normalizeBoolean = (value) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1;
  if (typeof value === 'string') {
    const trimmed = value.trim().toLowerCase();
    if (['true', '1', 'yes', 'on'].includes(trimmed)) return true;
    if (['false', '0', 'no', 'off', ''].includes(trimmed)) return false;
  }
  return value;
};

const normalizeCertificatePayload = (body = {}) => {
  const payload = { ...body };

  if (payload.name && typeof payload.name === 'string') payload.name = payload.name.trim();
  if (payload.issuer && typeof payload.issuer === 'string') payload.issuer = payload.issuer.trim();
  if (payload.is_active !== undefined) payload.is_active = normalizeBoolean(payload.is_active);
  if (payload.sort_order !== undefined && payload.sort_order !== null && payload.sort_order !== '') {
    payload.sort_order = Number.parseInt(payload.sort_order, 10);
  }

  return payload;
};

const getCertificates = catchAsync(async (req, res) => {
  const certificates = await Certificate.findAll({
    where: { is_active: true },
    order: [['sort_order', 'ASC'], ['issue_date', 'DESC']]
  });
  res.status(200).json({ success: true, results: certificates.length, data: { certificates } });
});

const createCertificate = catchAsync(async (req, res) => {
  const certData = normalizeCertificatePayload(req.body);

  if (req.files) {
    if (req.files.cert_file) {
      const f = req.files.cert_file[0];
      certData.file_url = f.location || `${req.protocol}://${req.get('host')}/uploads/certificates/${f.filename}`;
    }
    if (req.files.badge) {
      const f = req.files.badge[0];
      certData.badge_url = f.location || `${req.protocol}://${req.get('host')}/uploads/badges/${f.filename}`;
    }
  }

  const certificate = await Certificate.create(certData);
  res.status(201).json({ success: true, message: 'Certificate added.', data: { certificate } });
});

const updateCertificate = catchAsync(async (req, res, next) => {
  const certificate = await Certificate.findByPk(req.params.id);
  if (!certificate) return next(new AppError('Certificate not found.', 404));

  const updateData = normalizeCertificatePayload(req.body);
  if (req.files?.cert_file) {
    const f = req.files.cert_file[0];
    updateData.file_url = f.location || `${req.protocol}://${req.get('host')}/uploads/certificates/${f.filename}`;
  }
  if (req.files?.badge) {
    const f = req.files.badge[0];
    updateData.badge_url = f.location || `${req.protocol}://${req.get('host')}/uploads/badges/${f.filename}`;
  }

  await certificate.update(updateData);
  res.status(200).json({ success: true, message: 'Certificate updated.', data: { certificate } });
});

const deleteCertificate = catchAsync(async (req, res, next) => {
  const certificate = await Certificate.findByPk(req.params.id);
  if (!certificate) return next(new AppError('Certificate not found.', 404));
  await certificate.destroy();
  res.status(200).json({ success: true, message: 'Certificate deleted.' });
});

module.exports = { getCertificates, createCertificate, updateCertificate, deleteCertificate };
