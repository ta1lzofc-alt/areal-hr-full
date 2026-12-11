import * as Joi from 'joi';
export const employeeSchema = Joi.object({
 last_name: Joi.string().trim().max(100).required(),
 first_name: Joi.string().trim().max(100).required(),
 middle_name: Joi.string().trim().max(100).allow('', null).default(null),
 birth_date: Joi.date().iso().required(),
 passport_series: Joi.string().trim().max(10).required(),
 passport_number: Joi.string().trim().max(10).required(),
 passport_issue_date: Joi.date().iso().required(),
 passport_department_code: Joi.string().trim().max(10).required(),
 passport_issued_by: Joi.string().trim().required(),
 address_region: Joi.string().trim().max(150).required(),
 address_locality: Joi.string().trim().max(150).required(),
 address_street: Joi.string().trim().max(150).required(),
 address_house: Joi.string().trim().max(20).required(),
 address_building: Joi.string().trim().max(20).allow('', null).default(null),
 address_apartment: Joi.string().trim().max(20).allow('', null).default(null),
});
export const listQuerySchema = Joi.object({ include_deleted: Joi.boolean().default(false) });
export type EmployeeDto = {
 last_name:string; first_name:string; middle_name:string|null; birth_date:string;
 passport_series:string; passport_number:string; passport_issue_date:string;
 passport_department_code:string; passport_issued_by:string; address_region:string;
 address_locality:string; address_street:string; address_house:string;
 address_building:string|null; address_apartment:string|null;
};
