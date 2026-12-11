import * as Joi from 'joi';
export const fileSchema=Joi.object({
 employee_id:Joi.number().integer().positive().required(),
 name:Joi.string().trim().max(255).required(),
 file_path:Joi.string().trim().required(),
});
export const fileListSchema=Joi.object({employee_id:Joi.number().integer().positive(),include_deleted:Joi.boolean().default(false)});
export type FileDto={employee_id:number;name:string;file_path:string};
