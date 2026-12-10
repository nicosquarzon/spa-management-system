import { Router } from 'express';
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

paymentRouter.get('/', requirePermission(permissionCodes.payments.read), listPayments);
paymentRouter.get('/:id', requirePermission(permissionCodes.payments.read), getPayment);
paymentRouter.post('/', requirePermission(permissionCodes.payments.create), createPayment);
paymentRouter.put('/:id', requirePermission(permissionCodes.payments.update), updatePayment);
paymentRouter.delete('/:id', requirePermission(permissionCodes.payments.delete), deletePayment);
