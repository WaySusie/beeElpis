import { Controller, Get, Res } from '@nestjs/common';
import { ConfigService } from '../config/config.service';

@Controller()
export class FallbackController {
  constructor(private readonly configService: ConfigService) {}

  @Get('*')
  fallback(
    @Res() res: {
      redirect: (status: number, url: string) => void;
    },
  ) {
    const homePage = this.configService.get('homePage') || '/view/project-list';
    return res.redirect(302, homePage);
  }
}