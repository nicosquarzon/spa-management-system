import { Router } from 'express';
import {
  checkoutAppointment,
  checkoutPackage,
} from '../controllers/payment-checkout.controller.js';
import {
  createPayment,
  deletePayment,
  getPayment,
  listPayments,
  updatePayment,
} from '../controllers/payment.controller.js';
import { permissionCodes } from '../constants/permissions.js';
import { authenticateToken, requirePermission } from '../middlewares/authorization.middleware.js';

export const paymentRouter = Router();

paymentRouter.use(authenticateToken);

paymentRouter.post(
  '/checkout/appointment',
  requirePermission(permissionCodes.appointments.create),
  checkoutAppointment,
);
paymentRouter.post(
  '/checkout/package',
  requirePermission(permissionCodes.packageBookings.purchase),
  checkoutPackage,
);
paymentRouter.get('/', requirePermission(permissionCodes.payments.read), listPayments);
paymentRouter.get('/:id', requirePermission(permissionCodes.payments.read), getPayment);
paymentRouter.post('/', requirePermission(permissionCodes.payments.create), createPayment);
paymentRouter.put('/:id', requirePermission(permissionCodes.payments.update), updatePayment);
paymentRouter.delete('/:id', requirePermission(permissionCodes.payments.delete), deletePayment);
