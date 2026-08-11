import { Controller, Get, Post, Query, Res, Req, UseGuards, UnauthorizedException } from '@nestjs/common';
import { Response, Request } from 'express';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthGuard } from '../common/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';

@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Get('github')
  githubAuth(@Res() res: Response) {
    const url = this.authService.getGitHubAuthUrl();
    return res.redirect(url);
  }

  @Get('github/callback')
  async githubCallback(@Query('code') code: string, @Res() res: Response) {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    if (!code) {
      return res.redirect(`${frontendUrl}/login?error=no_code`);
    }

    try {
      const { sid, expiresAt } = await this.authService.handleGitHubCallback(code);
      const isProduction = this.configService.get<string>('NODE_ENV') === 'production';

      res.cookie('sid', sid, {
        httpOnly: true,
        secure: isProduction,
        sameSite: 'lax',
        expires: expiresAt,
        path: '/',
      });

      return res.redirect(`${frontendUrl}/dashboard`);
    } catch (err) {
      return res.redirect(`${frontendUrl}/login?error=auth_failed`);
    }
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res() res: Response) {
    const sid = req.cookies?.sid;
    if (sid) {
      await this.authService.logout(sid);
    }

    res.clearCookie('sid', { path: '/' });
    return res.json({ success: true, message: 'Logged out successfully' });
  }

  @Get('me')
  @UseGuards(AuthGuard)
  getMe(@CurrentUser() user: any) {
    return {
      id: user.id,
      githubId: user.githubId.toString(),
      username: user.username,
      email: user.email,
      avatarUrl: user.avatarUrl,
    };
  }
}
