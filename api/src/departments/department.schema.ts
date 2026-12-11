import * as Joi from 'joi';

export const departmentSchema = Joi.object({
  organization_id: Joi.number().integer().positive().required(),
  parent_id: Joi.number().integer().positive().allow(null).default(null),
  name: Joi.string().trim().max(255).required(),
  comment: Joi.string().trim().allow('', null).default(null),
});

export const departmentsQuerySchema = Joi.object({
  organization_id: Joi.number().integer().positive(),
  include_deleted: Joi.boolean().default(false),
});

export interface DepartmentDto {
  organization_id: number;
  parent_id: number | null;
  name: string;
  comment: string | null;
}

export interface DepartmentsQuery {
  organization_id?: number;
  include_deleted: boolean;
}
