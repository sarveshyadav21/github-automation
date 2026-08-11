import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../common/prisma.service';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  getGitHubAuthUrl(): string {
    const clientId = this.configService.get<string>('GITHUB_CLIENT_ID');
    const callbackUrl = this.configService.get<string>('GITHUB_CALLBACK_URL');
    const scope = 'user:email read:user';
    return `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(
      callbackUrl || '',
    )}&scope=${encodeURIComponent(scope)}`;
  }

  async handleGitHubCallback(code: string): Promise<{ sid: string; expiresAt: Date }> {
    const clientId = this.configService.get<string>('GITHUB_CLIENT_ID');
    const clientSecret = this.configService.get<string>('GITHUB_CLIENT_SECRET');

    if (!clientId || !clientSecret) {
      throw new Error('GitHub OAuth credentials are not configured in environment.');
    }

    // Exchange code for access token (used temporarily only to fetch identity)
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
      }),
    });

    const tokenData = await tokenResponse.json();

    if (tokenData.error || !tokenData.access_token) {
      this.logger.error(`GitHub OAuth token error: ${JSON.stringify(tokenData)}`);
      throw new UnauthorizedException('Failed to authenticate with GitHub.');
    }

    // Fetch user profile using temporary access token
    const userResponse = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        'User-Agent': 'Event-Driven-GitHub-Automation-Bot',
      },
    });

    const ghUser = await userResponse.json();

    if (!ghUser || !ghUser.id) {
      throw new UnauthorizedException('Failed to fetch GitHub user profile.');
    }

    // Fetch primary email if not public
    let email = ghUser.email;
    if (!email) {
      const emailResponse = await fetch('https://api.github.com/user/emails', {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          'User-Agent': 'Event-Driven-GitHub-Automation-Bot',
        },
      });
      const emails = await emailResponse.json();
      if (Array.isArray(emails) && emails.length > 0) {
        const primary = emails.find((e: any) => e.primary) || emails[0];
        email = primary.email;
      }
    }

    // Upsert local User record. WE DO NOT STORE THE USER ACCESS TOKEN long-term!
    const user = await this.prisma.user.upsert({
      where: { githubId: BigInt(ghUser.id) },
      update: {
        username: ghUser.login,
        email: email || null,
        avatarUrl: ghUser.avatar_url || null,
      },
      create: {
        githubId: BigInt(ghUser.id),
        username: ghUser.login,
        email: email || null,
        avatarUrl: ghUser.avatar_url || null,
      },
    });

    // Create session (expires in 7 days)
    const sid = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.prisma.session.create({
      data: {
        sid,
        userId: user.id,
        expiresAt,
      },
    });

    return { sid, expiresAt };
  }

  async logout(sid: string): Promise<void> {
    if (sid) {
      await this.prisma.session.deleteMany({
        where: { sid },
      });
    }
  }
}
