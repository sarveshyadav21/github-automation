import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Octokit } from '@octokit/rest';
import { createAppAuth } from '@octokit/auth-app';

@Injectable()
export class GitHubAppService {
  private readonly logger = new Logger(GitHubAppService.name);
  private tokenCache: Map<string, { token: string; expiresAt: Date }> = new Map();

  constructor(private readonly configService: ConfigService) {}

  /**
   * Generates or fetches a cached installation access token for a given GitHub App installation ID.
   */
  async getInstallationAccessToken(installationId: number | bigint): Promise<string> {
    const key = installationId.toString();
    const cached = this.tokenCache.get(key);

    // Return cached token if valid for at least another 5 minutes
    if (cached && cached.expiresAt.getTime() > Date.now() + 5 * 60 * 1000) {
      return cached.token;
    }

    const appId = this.configService.get<string>('GITHUB_APP_ID');
    const privateKeyRaw = this.configService.get<string>('GITHUB_PRIVATE_KEY');

    if (!appId || !privateKeyRaw) {
      throw new Error(
        'GITHUB_APP_ID or GITHUB_PRIVATE_KEY is not configured in environment.',
      );
    }

    // Replace escaped newlines if passed in single-line env string
    const privateKey = privateKeyRaw.replace(/\\n/g, '\n');

    const auth = createAppAuth({
      appId,
      privateKey,
      installationId: Number(installationId),
    });

    const installationAuthentication = await auth({ type: 'installation' });
    const expiresAt = new Date(installationAuthentication.expiresAt);

    this.tokenCache.set(key, {
      token: installationAuthentication.token,
      expiresAt,
    });

    return installationAuthentication.token;
  }

  /**
   * Returns an Octokit instance authenticated with a GitHub App Installation Access Token.
   */
  async getInstallationOctokit(installationId: number | bigint): Promise<Octokit> {
    const token = await this.getInstallationAccessToken(installationId);
    return new Octokit({ auth: token });
  }
}
