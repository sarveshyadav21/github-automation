import { Controller, Get, Post, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { RepositoriesService } from './repositories.service';
import { AuthGuard } from '../common/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';

@Controller('api/repositories')
@UseGuards(AuthGuard)
export class RepositoriesController {
  constructor(private readonly repositoriesService: RepositoriesService) {}

  @Get()
  getUserRepositories(@CurrentUser() user: any) {
    return this.repositoriesService.getUserRepositories(user.id);
  }

  @Post()
  connectRepository(
    @CurrentUser() user: any,
    @Body()
    body: {
      githubRepoId: number | string;
      owner: string;
      name: string;
      fullName: string;
      isPrivate?: boolean;
      defaultBranch?: string;
      webhookSecret?: string;
      installationId?: number | string;
    },
  ) {
    return this.repositoriesService.connectRepository(user.id, body);
  }

  @Delete(':id')
  disconnectRepository(@CurrentUser() user: any, @Param('id') id: string) {
    return this.repositoriesService.disconnectRepository(user.id, id);
  }
}
