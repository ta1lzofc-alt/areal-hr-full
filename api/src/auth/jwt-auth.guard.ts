import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';
@Injectable()
export class JwtAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    const secret = process.env.JWT_SECRET || '';
    try {
      if (!token || secret.length < 32) throw new Error();
      const parts = token.split('.');
      if (parts.length !== 3) throw new Error();
      const unsigned = `${parts[0]}.${parts[1]}`;
      const expected = createHmac('sha256', secret).update(unsigned).digest();
      const actual = Buffer.from(parts[2], 'base64url');
      if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new Error();
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
      if (!payload.sub || !payload.exp || payload.exp <= Math.floor(Date.now()/1000)) throw new Error();
      req.user = payload;
      return true;
    } catch { throw new UnauthorizedException('Отсутствует или недействителен Bearer-токен'); }
  }
}
