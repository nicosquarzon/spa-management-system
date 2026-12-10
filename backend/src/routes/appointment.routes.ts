import { Router } from 'express';
import {
  createAppointment,
  deleteAppointment,
  getAppointment,
  listAvailableSlots,
  listAppointments,
  listOwnAppointments,
  updateAppointment,
} from '../controllers/appointment.controller.js';
import { permissionCodes } from '../constants/permissions.js';
import { authenticateToken, requirePermission } from '../middlewares/authorization.middleware.js';

export const appointmentRouter = Router();

appointmentRouter.use(authenticateToken);

appointmentRouter.get(
  '/mine',
  requirePermission(permissionCodes.appointments.read),
  listOwnAppointments,
);
appointmentRouter.get(
  '/available',
  requirePermission(permissionCodes.appointments.read),
  listAvailableSlots,
);
appointmentRouter.get('/', requirePermission(permissionCodes.appointments.read), listAppointments);
appointmentRouter.get('/:id', requirePermission(permissionCodes.appointments.read), getAppointment);
appointmentRouter.post('/', requirePermission(permissionCodes.appointments.create), createAppointment);
appointmentRouter.put('/:id', requirePermission(permissionCodes.appointments.update), updateAppointment);
appointmentRouter.delete('/:id', requirePermission(permissionCodes.appointments.delete), deleteAppointment);
