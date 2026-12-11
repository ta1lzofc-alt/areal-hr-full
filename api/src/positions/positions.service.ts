import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';
import { PositionDto } from './position.schema';

@Injectable()
export class PositionsService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async findAll(includeDeleted: boolean) {
    const where = includeDeleted ? '' : 'WHERE deleted_at IS NULL';
    const { rows } = await this.pool.query(`SELECT * FROM positions ${where} ORDER BY id`);
    return rows;
  }

  async findOne(id: number) {
    const { rows } = await this.pool.query(
      'SELECT * FROM positions WHERE id = $1 AND deleted_at IS NULL',
      [id],
    );
    if (!rows[0]) throw new NotFoundException(`Должность ${id} не найдена`);
    return rows[0];
  }

  async create(dto: PositionDto) {
    const { rows } = await this.pool.query(
      'INSERT INTO positions (name) VALUES ($1) RETURNING *',
      [dto.name],
    );
    return rows[0];
  }

  async update(id: number, dto: PositionDto) {
    const { rows } = await this.pool.query(
      `UPDATE positions SET name = $1, updated_at = now()
       WHERE id = $2 AND deleted_at IS NULL RETURNING *`,
      [dto.name, id],
    );
    if (!rows[0]) throw new NotFoundException(`Должность ${id} не найдена`);
    return rows[0];
  }

  /** Мягкое удаление: запись остаётся в БД, проставляется deleted_at. */
  async remove(id: number) {
    const { rows: used } = await this.pool.query(
      `SELECT 1 FROM hr_operations
       WHERE position_id = $1 AND deleted_at IS NULL LIMIT 1`,
      [id],
    );
    if (used.length) {
      throw new ConflictException('Нельзя удалить должность, которая используется в кадровых операциях');
    }
    const { rows } = await this.pool.query(
      `UPDATE positions SET deleted_at = now(), updated_at = now()
       WHERE id = $1 AND deleted_at IS NULL RETURNING *`,
      [id],
    );
    if (!rows[0]) throw new NotFoundException(`Должность ${id} не найдена`);
    return rows[0];
  }
}
