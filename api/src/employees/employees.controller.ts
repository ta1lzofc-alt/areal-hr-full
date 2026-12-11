import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query } from '@nestjs/common';
import { JoiValidationPipe } from '../common/joi-validation.pipe';
import { employeeSchema, EmployeeDto, listQuerySchema } from './employee.schema';
import { EmployeesService } from './employees.service';
@Controller('employees')
export class EmployeesController {
 constructor(private readonly service:EmployeesService) {}
 @Get() findAll(@Query(new JoiValidationPipe(listQuerySchema)) q:{include_deleted:boolean}) { return this.service.findAll(q.include_deleted); }
 @Get(':id') findOne(@Param('id',ParseIntPipe) id:number) { return this.service.findOne(id); }
 @Post() create(@Body(new JoiValidationPipe(employeeSchema)) dto:EmployeeDto) { return this.service.create(dto); }
 @Put(':id') update(@Param('id',ParseIntPipe) id:number,@Body(new JoiValidationPipe(employeeSchema)) dto:EmployeeDto) { return this.service.update(id,dto); }
 @Delete(':id') remove(@Param('id',ParseIntPipe) id:number) { return this.service.remove(id); }
}
