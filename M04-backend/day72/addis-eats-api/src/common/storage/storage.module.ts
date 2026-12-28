import { Global, Module } from '@nestjs/common';
import { LocalStorageService, STORAGE } from './storage.service.js';

@Global()
@Module({
  providers: [{ provide: STORAGE, useClass: LocalStorageService }],
  exports: [STORAGE],
})
export class StorageModule {}
