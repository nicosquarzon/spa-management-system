import { Router } from 'express';
import {
  createPackageBooking,
  deletePackageBooking,
  getPackageBooking,
  listPackageBookings,
  listMyActivePackageBookings,
  updatePackageBooking,
} from '../controllers/package-booking.controller.js';
import { permissionCodes } from '../constants/permissions.js';
import { authenticateToken, requirePermission } from '../middlewares/authorization.middleware.js';

export const packageBookingRouter = Router();

packageBookingRouter.use(authenticateToken);

packageBookingRouter.get(
  '/',
  requirePermission(permissionCodes.packageBookings.read),
  listPackageBookings,
);
packageBookingRouter.get('/mine', listMyActivePackageBookings);
packageBookingRouter.get(
  '/:id',
  requirePermission(permissionCodes.packageBookings.read),
  getPackageBooking,
);
packageBookingRouter.post(
  '/',
  requirePermission(permissionCodes.packageBookings.create),
  createPackageBooking,
);
packageBookingRouter.put(
  '/:id',
  requirePermission(permissionCodes.packageBookings.update),
  updatePackageBooking,
);
packageBookingRouter.delete(
  '/:id',
  requirePermission(permissionCodes.packageBookings.delete),
  deletePackageBooking,
);
