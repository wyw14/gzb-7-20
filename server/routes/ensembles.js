const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { readJSON, writeJSON } = require('../utils/storage');

const router = express.Router();

router.get('/', (req, res) => {
  const ensembles = readJSON('ensembles.json', []);
  const users = readJSON('users.json', []);
  const { status, requiredLevel, keyword, creatorId } = req.query;

  let result = ensembles;

  if (status) {
    result = result.filter(e => e.status === status);
  }
  if (requiredLevel) {
    result = result.filter(e => e.requiredLevel === requiredLevel);
  }
  if (keyword) {
    const kw = keyword.toLowerCase();
    result = result.filter(e =>
      e.title.toLowerCase().includes(kw) ||
      e.mainPiece.toLowerCase().includes(kw) ||
      (e.description && e.description.toLowerCase().includes(kw))
    );
  }
  if (creatorId) {
    result = result.filter(e => e.creatorId === creatorId);
  }

  const enriched = result.map(e => ({
    ...e,
    creator: users.find(u => u.id === e.creatorId) || null,
    applicationCount: (e.applications || []).length
  }));

  res.json(enriched);
});

router.get('/:id', (req, res) => {
  const ensembles = readJSON('ensembles.json', []);
  const users = readJSON('users.json', []);
  const ensemble = ensembles.find(e => e.id === req.params.id);

  if (!ensemble) {
    return res.status(404).json({ error: '合奏项目不存在' });
  }

  const enriched = {
    ...ensemble,
    creator: users.find(u => u.id === ensemble.creatorId) || null,
    applications: (ensemble.applications || []).map(app => ({
      ...app,
      applicant: users.find(u => u.id === app.applicantId) || null
    }))
  };

  res.json(enriched);
});

router.post('/', (req, res) => {
  const ensembles = readJSON('ensembles.json', []);
  const { creatorId, title, mainPiece, creatorPart, missingParts, requiredLevel, rehearsalTime, location, description } = req.body;

  if (!creatorId || !title || !mainPiece || !missingParts || !missingParts.length || !requiredLevel || !rehearsalTime) {
    return res.status(400).json({ error: '请填写完整的合奏信息' });
  }

  const newEnsemble = {
    id: 'ens' + uuidv4().slice(0, 8),
    creatorId,
    title,
    mainPiece,
    creatorPart: creatorPart || '',
    missingParts,
    requiredLevel,
    rehearsalTime,
    location: location || '',
    description: description || '',
    status: 'recruiting',
    applications: [],
    createdAt: new Date().toISOString()
  };

  ensembles.push(newEnsemble);
  writeJSON('ensembles.json', ensembles);

  res.json({ success: true, ensemble: newEnsemble });
});

router.put('/:id', (req, res) => {
  const ensembles = readJSON('ensembles.json', []);
  const idx = ensembles.findIndex(e => e.id === req.params.id);

  if (idx === -1) {
    return res.status(404).json({ error: '合奏项目不存在' });
  }

  ensembles[idx] = {
    ...ensembles[idx],
    ...req.body,
    id: ensembles[idx].id,
    creatorId: ensembles[idx].creatorId,
    applications: ensembles[idx].applications,
    createdAt: ensembles[idx].createdAt,
    updatedAt: new Date().toISOString()
  };

  writeJSON('ensembles.json', ensembles);
  res.json({ success: true, ensemble: ensembles[idx] });
});

router.delete('/:id', (req, res) => {
  const ensembles = readJSON('ensembles.json', []);
  const idx = ensembles.findIndex(e => e.id === req.params.id);

  if (idx === -1) {
    return res.status(404).json({ error: '合奏项目不存在' });
  }

  ensembles.splice(idx, 1);
  writeJSON('ensembles.json', ensembles);
  res.json({ success: true });
});

router.post('/:id/apply', (req, res) => {
  const ensembles = readJSON('ensembles.json', []);
  const idx = ensembles.findIndex(e => e.id === req.params.id);

  if (idx === -1) {
    return res.status(404).json({ error: '合奏项目不存在' });
  }

  const ensemble = ensembles[idx];

  if (ensemble.status !== 'recruiting') {
    return res.status(400).json({ error: '该合奏项目已停止招募' });
  }

  const { applicantId, part, instrument, message } = req.body;

  if (!applicantId || !part) {
    return res.status(400).json({ error: '请填写申请信息' });
  }

  const alreadyApplied = (ensemble.applications || []).some(
    app => app.applicantId === applicantId && app.status !== 'rejected'
  );

  if (alreadyApplied) {
    return res.status(400).json({ error: '你已经申请过了' });
  }

  const application = {
    applicantId,
    part,
    instrument: instrument || '',
    message: message || '',
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  if (!ensemble.applications) {
    ensemble.applications = [];
  }
  ensemble.applications.push(application);

  writeJSON('ensembles.json', ensembles);
  res.json({ success: true, application });
});

router.put('/:id/applications/:applicantId', (req, res) => {
  const ensembles = readJSON('ensembles.json', []);
  const idx = ensembles.findIndex(e => e.id === req.params.id);

  if (idx === -1) {
    return res.status(404).json({ error: '合奏项目不存在' });
  }

  const ensemble = ensembles[idx];
  const { applicantId } = req.params;
  const { status } = req.body;

  const appIdx = (ensemble.applications || []).findIndex(
    app => app.applicantId === applicantId
  );

  if (appIdx === -1) {
    return res.status(404).json({ error: '申请不存在' });
  }

  ensemble.applications[appIdx].status = status;
  ensemble.applications[appIdx].repliedAt = new Date().toISOString();

  if (status === 'approved') {
    const approvedPart = ensemble.applications[appIdx].part;
    ensemble.missingParts = ensemble.missingParts.filter(p => p !== approvedPart);

    if (ensemble.missingParts.length === 0) {
      ensemble.status = 'full';
    }
  }

  writeJSON('ensembles.json', ensembles);
  res.json({ success: true, application: ensemble.applications[appIdx] });
});

module.exports = router;
