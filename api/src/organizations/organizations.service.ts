import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';
import { OrganizationDto } from './organization.schema';

@Injectable()
export class OrganizationsService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async findAll(includeDeleted: boolean) {
    const where = includeDeleted ? '' : 'WHERE deleted_at IS NULL';
    const { rows } = await this.pool.query(`SELECT * FROM organizations ${where} ORDER BY id`);
    return rows;
  }

  async findOne(id: number) {
    const { rows } = await this.pool.query(
      'SELECT * FROM organizations WHERE id = $1 AND deleted_at IS NULL',
      [id],
    );
    if (!rows[0]) throw new NotFoundException(`Организация ${id} не найдена`);
    return rows[0];
  }

  async create(dto: OrganizationDto) {
    const { rows } = await this.pool.query(
      'INSERT INTO organizations (name, comment) VALUES ($1, $2) RETURNING *',
      [dto.name, dto.comment],
    );
    return rows[0];
  }

  async update(id: number, dto: OrganizationDto) {
    const { rows } = await this.pool.query(
      `UPDATE organizations SET name = $1, comment = $2, updated_at = now()
       WHERE id = $3 AND deleted_at IS NULL RETURNING *`,
      [dto.name, dto.comment, id],
    );
    if (!rows[0]) throw new NotFoundException(`Организация ${id} не найдена`);
    return rows[0];
  }

  /** Мягкое удаление: запись остаётся в БД, проставляется deleted_at. */
  async remove(id: number) {
    const { rows: deps } = await this.pool.query(
      'SELECT 1 FROM departments WHERE organization_id = $1 AND deleted_at IS NULL LIMIT 1',
      [id],
    );
    if (deps.length) {
      throw new ConflictException('Нельзя удалить организацию, в которой есть отделы');
    }
    const { rows } = await this.pool.query(
      `UPDATE organizations SET deleted_at = now(), updated_at = now()
       WHERE id = $1 AND deleted_at IS NULL RETURNING *`,
      [id],
    );
    if (!rows[0]) throw new NotFoundException(`Организация ${id} не найдена`);
    return rows[0];
  }
}
