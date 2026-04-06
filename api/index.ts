import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';

let cachedApp: any;

export default async function handler(req: any, res: any) {
  try {
    if (!cachedApp) {
      console.log('Initializing NestJS app...');
      cachedApp = await NestFactory.create(AppModule);
      cachedApp.enableCors();
      await cachedApp.init();
      console.log('NestJS app initialized.');
    }
    const instance = cachedApp.getHttpAdapter().getInstance();
    return instance(req, res);
  } catch (error) {
    console.error('Error during NestJS initialization:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to initialize the application. Check your environment variables (e.g., MONGODB_URI).',
      details: error.message,
    });
  }
}
