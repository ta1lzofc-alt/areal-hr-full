import * as Joi from 'joi';

export const positionSchema = Joi.object({
  name: Joi.string().trim().max(255).required(),
});

export const listQuerySchema = Joi.object({
  include_deleted: Joi.boolean().default(false),
});

export interface PositionDto {
  name: string;
}
