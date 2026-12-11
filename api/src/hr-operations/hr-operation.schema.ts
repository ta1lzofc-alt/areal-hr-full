import * as Joi from 'joi';
export const operationSchema=Joi.object({
 employee_id:Joi.number().integer().positive().required(),
 type:Joi.string().valid('hire','salary_change','department_change','dismissal').required(),
 department_id:Joi.number().integer().positive().allow(null).default(null),
 position_id:Joi.number().integer().positive().allow(null).default(null),
 salary:Joi.number().min(0).precision(2).allow(null).default(null),
 created_by:Joi.number().integer().positive().allow(null).default(null),
});
export const operationListSchema=Joi.object({employee_id:Joi.number().integer().positive(),include_deleted:Joi.boolean().default(false)});
export type OperationDto={employee_id:number;type:'hire'|'salary_change'|'department_change'|'dismissal';department_id:number|null;position_id:number|null;salary:number|null;created_by:number|null};
