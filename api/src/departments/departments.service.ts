import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';
import { DepartmentDto, DepartmentsQuery } from './department.schema';

@Injectable()
export class DepartmentsService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async findAll(query: DepartmentsQuery) {
    const conditions: string[] = [];
    const params: unknown[] = [];
    if (!query.include_deleted) conditions.push('deleted_at IS NULL');
    if (query.organization_id) {
      params.push(query.organization_id);
      conditions.push(`organization_id = $${params.length}`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await this.pool.query(
      `SELECT * FROM departments ${where} ORDER BY id`,
      params,
    );
    return rows;
  }

  async findOne(id: number) {
    const { rows } = await this.pool.query(
      'SELECT * FROM departments WHERE id = $1 AND deleted_at IS NULL',
      [id],
    );
    if (!rows[0]) throw new NotFoundException(`Отдел ${id} не найден`);
    return rows[0];
  }

  async create(dto: DepartmentDto) {
    await this.validateRelations(dto);
    const { rows } = await this.pool.query(
      `INSERT INTO departments (organization_id, parent_id, name, comment)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [dto.organization_id, dto.parent_id, dto.name, dto.comment],
    );
    return rows[0];
  }

  async update(id: number, dto: DepartmentDto) {
    const current = await this.findOne(id);
    await this.validateRelations(dto, id);

    if (current.organization_id !== dto.organization_id && (await this.hasChildren(id))) {
      throw new BadRequestException(
        'Нельзя перенести в другую организацию отдел, у которого есть вложенные отделы',
      );
    }

    const { rows } = await this.pool.query(
      `UPDATE departments
       SET organization_id = $1, parent_id = $2, name = $3, comment = $4, updated_at = now()
       WHERE id = $5 AND deleted_at IS NULL RETURNING *`,
      [dto.organization_id, dto.parent_id, dto.name, dto.comment, id],
    );
    return rows[0];
  }

  /** Мягкое удаление: запись остаётся в БД, проставляется deleted_at. */
  async remove(id: number) {
    if (await this.hasChildren(id)) {
      throw new ConflictException('Нельзя удалить отдел, у которого есть вложенные отделы');
    }
    const { rows } = await this.pool.query(
      `UPDATE departments SET deleted_at = now(), updated_at = now()
       WHERE id = $1 AND deleted_at IS NULL RETURNING *`,
      [id],
    );
    if (!rows[0]) throw new NotFoundException(`Отдел ${id} не найден`);
    return rows[0];
  }

  private async hasChildren(id: number): Promise<boolean> {
    const { rows } = await this.pool.query(
      'SELECT 1 FROM departments WHERE parent_id = $1 AND deleted_at IS NULL LIMIT 1',
      [id],
    );
    return rows.length > 0;
  }

  /**
   * Проверяет, что организация и родительский отдел существуют, родитель относится
   * к той же организации, а при редактировании отдел не становится потомком самого себя.
   */
  private async validateRelations(dto: DepartmentDto, selfId?: number) {
    const { rows: org } = await this.pool.query(
      'SELECT 1 FROM organizations WHERE id = $1 AND deleted_at IS NULL',
      [dto.organization_id],
    );
    if (!org.length) {
      throw new BadRequestException(`Организация ${dto.organization_id} не найдена`);
    }

    if (dto.parent_id === null) return;

    const { rows: parent } = await this.pool.query(
      'SELECT organization_id FROM departments WHERE id = $1 AND deleted_at IS NULL',
      [dto.parent_id],
    );
    if (!parent[0]) {
      throw new BadRequestException(`Родительский отдел ${dto.parent_id} не найден`);
    }
    if (parent[0].organization_id !== dto.organization_id) {
      throw new BadRequestException('Родительский отдел относится к другой организации');
    }

    if (selfId !== undefined) {
      const { rows: cycle } = await this.pool.query(
        `WITH RECURSIVE subtree AS (
           SELECT id FROM departments WHERE id = $1
           UNION ALL
           SELECT d.id FROM departments d JOIN subtree s ON d.parent_id = s.id
         )
         SELECT 1 FROM subtree WHERE id = $2`,
        [selfId, dto.parent_id],
      );
      if (cycle.length) {
        throw new BadRequestException('Отдел не может быть вложен в самого себя или в свой дочерний отдел');
      }
    }
  }
}
