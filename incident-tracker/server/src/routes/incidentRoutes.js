import { Router } from 'express';
import * as c from '../controllers/incidentController.js';
import { requireAuth } from '../middleware/auth.js';

export function incidentRoutes(jwtSecret) {
  const router = Router();
  router.use(requireAuth(jwtSecret));
  router.route('/').get(c.listIncidents).post(c.createIncident);
  router.get('/stats', c.getStats); // must come before /:id
  router.route('/:id').get(c.getIncident).patch(c.updateIncident).delete(c.deleteIncident);
  router.patch('/:id/status', c.changeStatus);
  router.post('/:id/notes', c.addNote);
  return router;
}
