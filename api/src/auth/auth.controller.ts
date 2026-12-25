import { Body, Controller, Get, Post, Req, UseGuards, BadRequestException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { Roles } from './roles.decorator';
import { RolesGuard } from './roles.guard';
import { Public } from './public.decorator';

const validateUser = (d: any, withRole = false) => {
  if (!d || typeof d !== 'object' || typeof d.last_name !== 'string' || !d.last_name.trim() ||
      typeof d.first_name !== 'string' || !d.first_name.trim() ||
      typeof d.login !== 'string' || !/^[a-zA-Z0-9_.-]{3,100}$/.test(d.login) ||
      typeof d.password !== 'string' || d.password.length < (withRole ? 8 : 12) ||
      (d.middle_name != null && typeof d.middle_name !== 'string') ||
      (withRole && !['admin','hr_manager'].includes(d.role))) {
    throw new BadRequestException('Некорректные данные пользователя; пароль должен содержать не менее 12 символов при первичной настройке');
  }
};
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  @Public() @Post('login') login(@Body() dto: any) {
    if (!dto || typeof dto.login !== 'string' || typeof dto.password !== 'string') throw new BadRequestException('Укажите login и password');
    return this.auth.login(dto.login, dto.password);
  }
  @Public() @Post('bootstrap') bootstrap(@Body() dto: any) { validateUser(dto); return this.auth.bootstrap(dto); }
  @UseGuards(JwtAuthGuard)
  @Get('me') me(@Req() req: any) { return this.auth.me(req.user.sub); }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Post('users') createUser(@Body() dto: any) { validateUser(dto, true); return this.auth.createUser(dto); }
}
