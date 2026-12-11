import * as Joi from 'joi';

export const organizationSchema = Joi.object({
  name: Joi.string().trim().max(255).required(),
  comment: Joi.string().trim().allow('', null).default(null),
});

export const listQuerySchema = Joi.object({
  include_deleted: Joi.boolean().default(false),
});

export interface OrganizationDto {
  name: string;
  comment: string | null;
}
