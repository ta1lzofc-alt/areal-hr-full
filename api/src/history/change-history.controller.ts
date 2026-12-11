import { Controller,Get,Param,ParseIntPipe,Query,NotFoundException } from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';
@Controller('change-history')
export class ChangeHistoryController {
 constructor(@Inject(PG_POOL) private readonly pool:Pool){}
 @Get()
 async findAll(@Query('entity_type') entityType?:string,@Query('entity_id') entityId?:string){
  const allowed=['organization','department','position','employee','hr_operation'];
  if(entityType && !allowed.includes(entityType)) return [];
  const conditions:string[]=[];const params:any[]=[];
  if(entityType){params.push(entityType);conditions.push(`entity_type=$${params.length}`);}
  if(entityId){const id=Number(entityId);if(!Number.isInteger(id)||id<1)return [];params.push(id);conditions.push(`entity_id=$${params.length}`);}
  const {rows}=await this.pool.query(`SELECT * FROM change_history ${conditions.length?'WHERE '+conditions.join(' AND '):''} ORDER BY changed_at DESC,id DESC LIMIT 500`,params);
  return rows;
 }
 @Get(':id')
 async findOne(@Param('id',ParseIntPipe) id:number){const {rows}=await this.pool.query('SELECT * FROM change_history WHERE id=$1',[id]);if(!rows[0]) throw new NotFoundException(`Запись истории ${id} не найдена`); return rows[0];}
}
