import type { Request, Response } from 'express';
import { createUserSchema, updateUserSchema, userIdSchema } from '../schemas/user.schema.js';
import { userService } from '../services/user.service.js';

export const listUsers = async (_req: Request, res: Response) => {
  res.json(await userService.findAll());
};

export const getUser = async (req: Request, res: Response) => {
  const { id } = userIdSchema.parse(req.params);
  res.json(await userService.findById(id));
};

export const createUser = async (req: Request, res: Response) => {
  const data = createUserSchema.parse(req.body);
  res.status(201).json(await userService.create(data));
};

export const updateUser = async (req: Request, res: Response) => {
  const { id } = userIdSchema.parse(req.params);
  const data = updateUserSchema.parse(req.body);
  res.json(await userService.update(id, data));
};

export const deleteUser = async (req: Request, res: Response) => {
  const { id } = userIdSchema.parse(req.params);
  await userService.delete(id);
  res.status(204).send();
};
