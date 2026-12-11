import { Body,Controller,Delete,Get,Param,ParseIntPipe,Post,Put,Query } from '@nestjs/common';
import { JoiValidationPipe } from '../common/joi-validation.pipe';
import { fileListSchema,fileSchema,FileDto } from './file.schema';
import { FilesService } from './files.service';
@Controller('files')
export class FilesController {
 constructor(private readonly service:FilesService){}
 @Get() findAll(@Query(new JoiValidationPipe(fileListSchema)) q:{employee_id?:number;include_deleted:boolean}){return this.service.findAll(q);}
 @Get(':id') findOne(@Param('id',ParseIntPipe) id:number){return this.service.findOne(id);}
 @Post() create(@Body(new JoiValidationPipe(fileSchema)) d:FileDto){return this.service.create(d);}
 @Put(':id') update(@Param('id',ParseIntPipe) id:number,@Body(new JoiValidationPipe(fileSchema)) d:FileDto){return this.service.update(id,d);}
 @Delete(':id') remove(@Param('id',ParseIntPipe) id:number){return this.service.remove(id);}
}
