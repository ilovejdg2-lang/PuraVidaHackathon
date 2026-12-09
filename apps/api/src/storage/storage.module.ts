import { Module } from '@nestjs/common';
import { STORAGE_PORT, SupabaseStorage } from './storage.js';

/**
 * StorageModule — capa de infraestructura de almacenamiento.
 *
 * Es el ÚNICO punto que conoce la implementación concreta (SupabaseStorage) y
 * la ata al puerto `STORAGE_PORT`. El dominio consume solo el puerto; si se
 * migra a otro proveedor (S3/MinIO), se cambia aquí la implementación.
 */
const storageProvider = { provide: STORAGE_PORT, useClass: SupabaseStorage };

@Module({
  providers: [storageProvider],
  exports: [storageProvider],
})
export class StorageModule {}
