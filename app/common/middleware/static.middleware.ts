import { INestApplication } from '@nestjs/common';
import { createRequire } from 'module';
import path from 'path';

const requireExpress = createRequire(__filename);

const staticOptions = { fallthrough: true, redirect: false };

export function applyStaticAssets(app: INestApplication) {
  const express = requireExpress('express');
  const httpApp = app.getHttpAdapter().getInstance();

  const businessPublic = path.resolve(process.cwd(), 'app/public');
  const frameworkPublic = path.resolve(__dirname, '../../../app/public');

  httpApp.use(express.static(businessPublic, staticOptions));
  httpApp.use(express.static(frameworkPublic, staticOptions));
}