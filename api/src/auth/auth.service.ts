import { Injectable, UnauthorizedException, ConflictException, ForbiddenException } from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { Pool } from 'pg';
import { promisify } from 'util';
import { randomBytes, timingSafeEqual, scrypt as scryptCallback, createHmac } from 'crypto';
import { PG_POOL } from '../database/database.module';

const scrypt = promisify(scryptCallback);
const b64 = (value: string | Buffer) => Buffer.from(value).toString('base64url');
@Injectable()
export class AuthService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}
  private async hash(password: string) {
    const salt = randomBytes(16).toString('hex');
    const key = await scrypt(password, salt, 64) as Buffer;
    return `scrypt$${salt}$${key.toString('hex')}`;
  }
  private async verify(password: string, encoded: string) {
    const [scheme, salt, stored] = encoded.split('$');
    if (scheme !== 'scrypt' || !salt || !stored) return false;
    const actual = await scrypt(password, salt, 64) as Buffer;
    const expected = Buffer.from(stored, 'hex');
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }
  private token(user: any) {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) throw new Error('JWT_SECRET должен содержать не менее 32 символов');
    const now = Math.floor(Date.now() / 1000);
    const ttl = process.env.JWT_EXPIRES_IN || '8h';
    const match = /^(\\d+)([smhd])$/.exec(ttl);
    if (!match) throw new Error('JWT_EXPIRES_IN должен иметь формат, например 8h');
    const expires = Number(match[1]) * ({ s: 1, m: 60, h: 3600, d: 86400 } as any)[match[2]];
    const header = b64(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = b64(JSON.stringify({ sub: user.id, login: user.login, role: user.role, iat: now, exp: now + expires }));
    const unsigned = `${header}.${payload}`;
    return `${unsigned}.${createHmac('sha256', secret).update(unsigned).digest('base64url')}`;
  }
  async login(login: string, password: string) {
    const { rows } = await this.pool.query(
      'SELECT id, login, password_hash, role, first_name, last_name FROM users WHERE login=$1 AND deleted_at IS NULL', [login]);
    const user = rows[0];
    if (!user || !(await this.verify(password, user.password_hash))) throw new UnauthorizedException('Неверный логин или пароль');
    return { access_token: this.token(user), user: this.publicUser(user) };
  }
  async bootstrap(dto: any) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(734921)');
      const count = await client.query('SELECT count(*)::int AS count FROM users WHERE deleted_at IS NULL');
      if (count.rows[0].count !== 0) throw new ForbiddenException('Первичная настройка уже выполнена');
      const hash = await this.hash(dto.password);
      const { rows } = await client.query(
        `INSERT INTO users(last_name,first_name,middle_name,login,password_hash,role)
         VALUES($1,$2,$3,$4,$5,'admin') RETURNING id,login,role,first_name,last_name`,
        [dto.last_name,dto.first_name,dto.middle_name ?? null,dto.login,hash]);
      await client.query('COMMIT');
      return this.publicUser(rows[0]);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally { client.release(); }
  }
  async createUser(dto: any) {
    const hash = await this.hash(dto.password);
    try {
      const { rows } = await this.pool.query(
        `INSERT INTO users(last_name,first_name,middle_name,login,password_hash,role)
         VALUES($1,$2,$3,$4,$5,$6) RETURNING id,login,role,first_name,last_name`,
        [dto.last_name,dto.first_name,dto.middle_name ?? null,dto.login,hash,dto.role]);
      return this.publicUser(rows[0]);
    } catch (e: any) {
      if (e.code === '23505') throw new ConflictException('Пользователь с таким логином уже существует');
      throw e;
    }
  }
  async me(id: number) {
    const { rows } = await this.pool.query('SELECT id,login,role,first_name,last_name FROM users WHERE id=$1 AND deleted_at IS NULL',[id]);
    if (!rows[0]) throw new UnauthorizedException();
    return this.publicUser(rows[0]);
  }
  private publicUser(u: any) {
    return { id: u.id, login: u.login, role: u.role, first_name: u.first_name, last_name: u.last_name };
  }
}
