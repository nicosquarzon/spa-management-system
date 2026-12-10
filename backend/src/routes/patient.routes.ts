import { Router } from 'express';
import {
  createPatient,
  deletePatient,
  getPatient,
  listPatients,
  updatePatient,
} from '../controllers/patient.controller.js';
import { permissionCodes } from '../constants/permissions.js';
import { authenticateToken, requirePermission } from '../middlewares/authorization.middleware.js';

export const patientRouter = Router();

patientRouter.use(authenticateToken);

patientRouter.get('/', requirePermission(permissionCodes.patients.read), listPatients);
patientRouter.get('/:id', requirePermission(permissionCodes.patients.read), getPatient);
patientRouter.post('/', requirePermission(permissionCodes.patients.create), createPatient);
patientRouter.put('/:id', requirePermission(permissionCodes.patients.update), updatePatient);
patientRouter.delete('/:id', requirePermission(permissionCodes.patients.delete), deletePatient);
