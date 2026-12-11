import { BadRequestException, PipeTransform } from '@nestjs/common';
import * as Joi from 'joi';

/** Валидирует тело запроса или query-параметры по Joi-схеме. */
export class JoiValidationPipe implements PipeTransform {
  constructor(private readonly schema: Joi.ObjectSchema) {}

  transform(value: unknown) {
    const { error, value: validated } = this.schema.validate(value, {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });
    if (error) {
      throw new BadRequestException(error.details.map((d) => d.message));
    }
    return validated;
  }
}
