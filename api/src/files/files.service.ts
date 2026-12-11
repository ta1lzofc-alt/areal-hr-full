import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';
import { FileDto } from './file.schema';
@Injectable()
export class FilesService {
 constructor(@Inject(PG_POOL) private readonly pool:Pool) {}
 async findAll(q:{employee_id?:number;include_deleted:boolean}) {
  const w:string[]=[]; const p:any[]=[];
  if(!q.include_deleted) w.push('deleted_at IS NULL');
  if(q.employee_id){p.push(q.employee_id);w.push(`employee_id=$${p.length}`);}
  const {rows}=await this.pool.query(`SELECT * FROM files ${w.length?'WHERE '+w.join(' AND '):''} ORDER BY id`,p); return rows;
 }
 async findOne(id:number) {
  const {rows}=await this.pool.query('SELECT * FROM files WHERE id=$1 AND deleted_at IS NULL',[id]);
  if(!rows[0]) throw new NotFoundException(`Файл ${id} не найден`); return rows[0];
 }
 private async checkEmployee(id:number){const r=await this.pool.query('SELECT 1 FROM employees WHERE id=$1 AND deleted_at IS NULL',[id]);if(!r.rowCount)throw new BadRequestException(`Сотрудник ${id} не найден`);}
 async create(d:FileDto){await this.checkEmployee(d.employee_id);const {rows}=await this.pool.query('INSERT INTO files(employee_id,name,file_path) VALUES($1,$2,$3) RETURNING *',[d.employee_id,d.name,d.file_path]);
  await this.audit(rows[0].id,{created:true,name:d.name,employee_id:d.employee_id}); return rows[0];}
 async update(id:number,d:FileDto){const old=await this.findOne(id);await this.checkEmployee(d.employee_id);
  const {rows}=await this.pool.query('UPDATE files SET employee_id=$1,name=$2,file_path=$3,updated_at=now() WHERE id=$4 AND deleted_at IS NULL RETURNING *',[d.employee_id,d.name,d.file_path,id]);
  const changed:any={}; for(const f of ['employee_id','name']) if(old[f]!==rows[0][f]) changed[f]={old:old[f],new:rows[0][f]};
  if(Object.keys(changed).length) await this.audit(id,changed); return rows[0];}
 async remove(id:number){const {rows}=await this.pool.query('UPDATE files SET deleted_at=now(),updated_at=now() WHERE id=$1 AND deleted_at IS NULL RETURNING *',[id]);if(!rows[0])throw new NotFoundException(`Файл ${id} не найден`);
  await this.audit(id,{deleted:true}); return rows[0];}
 private async audit(id:number,data:any){await this.pool.query("INSERT INTO change_history(entity_type,entity_id,changed_fields) VALUES('file',$1,$2)",[id,JSON.stringify(data)]);}
}
