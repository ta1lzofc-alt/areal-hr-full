import { Body,Controller,Delete,Get,Param,ParseIntPipe,Post,Put,Query } from '@nestjs/common';
import { JoiValidationPipe } from '../common/joi-validation.pipe';
import { operationListSchema,operationSchema,OperationDto } from './hr-operation.schema';
import { HrOperationsService } from './hr-operations.service';
@Controller('hr-operations')
export class HrOperationsController {
 constructor(private readonly service:HrOperationsService){}
 @Get() findAll(@Query(new JoiValidationPipe(operationListSchema)) q:{employee_id?:number;include_deleted:boolean}){return this.service.findAll(q);}
 @Get(':id') findOne(@Param('id',ParseIntPipe) id:number){return this.service.findOne(id);}
 @Post() create(@Body(new JoiValidationPipe(operationSchema)) d:OperationDto){return this.service.create(d);}
 @Put(':id') update(@Param('id',ParseIntPipe) id:number,@Body(new JoiValidationPipe(operationSchema)) d:OperationDto){return this.service.update(id,d);}
 @Delete(':id') remove(@Param('id',ParseIntPipe) id:number){return this.service.remove(id);}
}
