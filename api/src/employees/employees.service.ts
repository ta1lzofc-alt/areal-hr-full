import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';
import { EmployeeDto } from './employee.schema';
const fields = ['last_name','first_name','middle_name','birth_date','passport_series','passport_number','passport_issue_date','passport_department_code','passport_issued_by','address_region','address_locality','address_street','address_house','address_building','address_apartment'];
@Injectable()
export class EmployeesService {
 constructor(@Inject(PG_POOL) private readonly pool: Pool) {}
 async findAll(includeDeleted:boolean) {
  const {rows}=await this.pool.query(`SELECT * FROM employees ${includeDeleted?'':'WHERE deleted_at IS NULL'} ORDER BY id`);
  return rows;
 }
 async findOne(id:number) {
  const {rows}=await this.pool.query('SELECT * FROM employees WHERE id=$1 AND deleted_at IS NULL',[id]);
  if(!rows[0]) throw new NotFoundException(`Сотрудник ${id} не найден`);
  return rows[0];
 }
 async create(dto:EmployeeDto) {
  const vals=fields.map(f=>(dto as any)[f] ?? null);
  const {rows}=await this.pool.query(`INSERT INTO employees (${fields.join(',')}) VALUES (${fields.map((_,i)=>`$${i+1}`).join(',')}) RETURNING *`,vals);
  await this.audit(rows[0].id,'employee',{created:true,last_name:rows[0].last_name,first_name:rows[0].first_name});
  return rows[0];
 }
 async update(id:number,dto:EmployeeDto) {
  const current=await this.findOne(id);
  const vals=fields.map(f=>(dto as any)[f] ?? null);
  const sets=fields.map((f,i)=>`${f}=$${i+1}`).join(',');
  const {rows}=await this.pool.query(`UPDATE employees SET ${sets},updated_at=now() WHERE id=$${fields.length+1} AND deleted_at IS NULL RETURNING *`,[...vals,id]);
  if(!rows[0]) throw new NotFoundException(`Сотрудник ${id} не найден`);
  const changed:any={};
  for (const f of fields) {
   if (['passport_series','passport_number','passport_issue_date','passport_department_code','passport_issued_by'].includes(f)) continue;
   if (String((current as any)[f] ?? '') !== String((rows[0] as any)[f] ?? '')) changed[f]={old:(current as any)[f],new:(rows[0] as any)[f]};
  }
  if (Object.keys(changed).length) await this.audit(id,'employee',changed);
  return rows[0];
 }
 async remove(id:number) {
  const {rows}=await this.pool.query('UPDATE employees SET deleted_at=now(),updated_at=now() WHERE id=$1 AND deleted_at IS NULL RETURNING *',[id]);
  if(!rows[0]) throw new NotFoundException(`Сотрудник ${id} не найден`);
  await this.audit(id,'employee',{deleted:true});
  return rows[0];
 }
 private async audit(id:number,type:string, data:any) {
  await this.pool.query('INSERT INTO change_history(entity_type,entity_id,changed_fields) VALUES ($1,$2,$3)',[type,id,JSON.stringify(data)]);
 }
}
