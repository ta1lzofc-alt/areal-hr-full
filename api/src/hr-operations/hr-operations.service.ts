import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';
import { OperationDto } from './hr-operation.schema';
@Injectable()
export class HrOperationsService {
 constructor(@Inject(PG_POOL) private readonly pool:Pool){}
 async findAll(q:{employee_id?:number;include_deleted:boolean}) {
  const w:string[]=[];const p:any[]=[];
  if(!q.include_deleted)w.push('deleted_at IS NULL');
  if(q.employee_id){p.push(q.employee_id);w.push(`employee_id=$${p.length}`);}
  const {rows}=await this.pool.query(`SELECT * FROM hr_operations ${w.length?'WHERE '+w.join(' AND '):''} ORDER BY id DESC`,p);return rows;
 }
 async findOne(id:number){const {rows}=await this.pool.query('SELECT * FROM hr_operations WHERE id=$1 AND deleted_at IS NULL',[id]);if(!rows[0])throw new NotFoundException(`Кадровая операция ${id} не найдена`);return rows[0];}
 private async validate(d:OperationDto){
  const checks:[string,number|null,string][]=[
   ['employees',d.employee_id,'Сотрудник'],['departments',d.department_id,'Отдел'],['positions',d.position_id,'Должность'],['users',d.created_by,'Пользователь']
  ];
  for(const [table,id,label] of checks){if(id===null)continue;const active=table==='users'?'deleted_at IS NULL':'deleted_at IS NULL';const r=await this.pool.query(`SELECT 1 FROM ${table} WHERE id=$1 AND ${active}`,[id]);if(!r.rowCount)throw new BadRequestException(`${label} ${id} не найден`);}
  if(d.type==='hire' && (!d.department_id || !d.position_id))throw new BadRequestException('Для приёма необходимо указать отдел и должность');
  if(d.type==='salary_change' && d.salary===null)throw new BadRequestException('Для изменения оклада необходимо указать salary');
  if(d.type==='department_change' && !d.department_id)throw new BadRequestException('Для перевода необходимо указать department_id');
 }
 async create(d:OperationDto){await this.validate(d);const {rows}=await this.pool.query('INSERT INTO hr_operations(employee_id,type,department_id,position_id,salary,created_by) VALUES($1,$2,$3,$4,$5,$6) RETURNING *',[d.employee_id,d.type,d.department_id,d.position_id,d.salary,d.created_by]);await this.audit(rows[0].id,rows[0]);return rows[0];}
 async update(id:number,d:OperationDto){await this.findOne(id);await this.validate(d);const {rows}=await this.pool.query('UPDATE hr_operations SET employee_id=$1,type=$2,department_id=$3,position_id=$4,salary=$5,created_by=$6,updated_at=now() WHERE id=$7 AND deleted_at IS NULL RETURNING *',[d.employee_id,d.type,d.department_id,d.position_id,d.salary,d.created_by,id]);await this.audit(id,rows[0]);return rows[0];}
 async remove(id:number){const {rows}=await this.pool.query('UPDATE hr_operations SET deleted_at=now(),updated_at=now() WHERE id=$1 AND deleted_at IS NULL RETURNING *',[id]);if(!rows[0])throw new NotFoundException(`Кадровая операция ${id} не найдена`);await this.audit(id,{deleted_at:rows[0].deleted_at});return rows[0];}
 private async audit(id:number,data:any){await this.pool.query("INSERT INTO change_history(entity_type,entity_id,changed_fields) VALUES('hr_operation',$1,$2)",[id,JSON.stringify(data)]);}
}
