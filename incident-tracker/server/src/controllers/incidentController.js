import { Incident, SEVERITIES, STATUSES, TRANSITIONS } from '../models/Incident.js';
import { HttpError } from '../utils/HttpError.js';
import { requireString } from '../utils/requireString.js';

const PAGE_SIZE = 10;
const EDITABLE = ['title', 'description', 'service', 'severity'];

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function pickEditable(body = {}) {
  const data = {};
  for (const field of EDITABLE) {
    if (body[field] !== undefined) data[field] = requireString(body[field], field);
  }
  return data;
}

async function findIncident(id) {
  const incident = await Incident.findById(id)
    .populate('createdBy', 'name')
    .populate('timeline.author', 'name');
  if (!incident) throw new HttpError(404, 'Incident not found');
  return incident;
}

export async function listIncidents(req, res) {
  const { status, severity, search } = req.query;
  const filter = {};
  if (STATUSES.includes(status)) filter.status = status;
  if (SEVERITIES.includes(severity)) filter.severity = severity;
  if (typeof search === 'string' && search.trim()) {
    const pattern = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: pattern }, { service: pattern }];
  }
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);

  const [items, total] = await Promise.all([
    Incident.find(filter)
      .select('-timeline -description')
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE),
    Incident.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) });
}

export async function getStats(_req, res) {
  const rows = await Incident.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  const stats = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const row of rows) stats[row._id] = row.count;
  res.json(stats);
}

export async function getIncident(req, res) {
  res.json(await findIncident(req.params.id));
}

export async function createIncident(req, res) {
  const data = pickEditable(req.body);
  for (const field of ['title', 'description', 'service']) requireString(data[field], field);
  const incident = await Incident.create({ ...data, createdBy: req.userId });
  res.status(201).json(await findIncident(incident.id));
}

export async function updateIncident(req, res) {
  const incident = await findIncident(req.params.id);
  incident.set(pickEditable(req.body));
  await incident.save();
  res.json(incident);
}

export async function changeStatus(req, res) {
  const next = requireString(req.body?.status, 'status');
  const current = await findIncident(req.params.id);
  if (!TRANSITIONS[current.status].includes(next)) {
    throw new HttpError(409, `Cannot change status from ${current.status} to ${next}`);
  }
  // The old status is part of the filter, so two people cannot both apply a change to it.
  const updated = await Incident.findOneAndUpdate(
    { _id: current._id, status: current.status },
    {
      $set: { status: next, resolvedAt: next === 'resolved' ? new Date() : null },
      $push: {
        timeline: {
          kind: 'status',
          message: `Status changed from ${current.status} to ${next}`,
          author: req.userId,
        },
      },
    },
    { returnDocument: 'after' }
  );
  if (!updated) throw new HttpError(409, 'Incident was changed by someone else, reload and retry');
  res.json(await findIncident(updated.id));
}

export async function addNote(req, res) {
  const message = requireString(req.body?.message, 'message');
  const incident = await findIncident(req.params.id);
  incident.timeline.push({ kind: 'note', message, author: req.userId });
  await incident.save();
  res.status(201).json(await findIncident(incident.id));
}

export async function deleteIncident(req, res) {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new HttpError(404, 'Incident not found');
  if (String(incident.createdBy) !== req.userId) {
    throw new HttpError(403, 'Only the person who reported it can delete it');
  }
  await incident.deleteOne();
  res.status(204).end();
}
