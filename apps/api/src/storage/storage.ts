import { Injectable, ServiceUnavailableException } from '@nestjs/common';

/**
 * StoragePort — puerto de almacenamiento privado de evidencias.
 *
 * Pertenece al dominio (define el contrato); NO conoce proveedor concreto.
 * La infraestructura vive detrás de una implementación (ver storage.module.ts).
 */
export abstract class StoragePort {
  /** URL firmada de descarga (expira) para un objeto. */
  abstract signObject(path: string): Promise<string>;
  /** Sube bytes a un objeto privado. */
  abstract putObject(path: string, mimeType: string, bytes: Buffer): Promise<void>;
  /** Elimina un objeto privado. */
  abstract deleteObject(path: string): Promise<void>;
}

export const STORAGE_PORT = Symbol('STORAGE_PORT');

/**
 * SupabaseStorage — implementación de StoragePort sobre Supabase Storage
 * (bucket `custody-evidence`). Vive en infraestructura; SOLO se referencia
 * desde el módulo de infra que la ata al puerto (storage.module.ts).
 */
@Injectable()
export class SupabaseStorage extends StoragePort {
  private readonly url: string;
  private readonly key: string;
  private readonly bucket = 'custody-evidence';

  constructor() {
    super();
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new ServiceUnavailableException('Falta configurar almacenamiento privado de evidencias');
    this.url = `${url.replace(/\/$/, '')}/storage/v1/object/${this.bucket}`;
    this.key = key;
  }

  private auth() {
    return { Authorization: `Bearer ${this.key}`, apikey: this.key };
  }

  async signObject(path: string): Promise<string> {
    const response = await fetch(`${this.url}/sign/${path}`, {
      method: 'POST', headers: { ...this.auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ expiresIn: 600 }), signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new ServiceUnavailableException('No se pudo abrir la evidencia');
    const data = await response.json() as { signedURL?: string };
    if (!data.signedURL) throw new ServiceUnavailableException('Enlace de evidencia inválido');
    if (!data.signedURL.startsWith('/object/sign/custody-evidence/'))
      throw new ServiceUnavailableException('Enlace de evidencia inválido');
    return `${this.url.replace('/object/custody-evidence', '')}${data.signedURL}`;
  }

  async putObject(path: string, mimeType: string, bytes: Buffer): Promise<void> {
    const uploaded = await fetch(`${this.url}/${path}`, {
      method: 'POST', headers: { ...this.auth(), 'Content-Type': mimeType, 'x-upsert': 'false' },
      body: new Uint8Array(bytes), signal: AbortSignal.timeout(30000),
    });
    if (!uploaded.ok) throw new ServiceUnavailableException('No se pudo guardar el archivo privado');
  }

  async deleteObject(path: string): Promise<void> {
    const removed = await fetch(`${this.url}/${path}`, {
      method: 'DELETE', headers: this.auth(), signal: AbortSignal.timeout(10000),
    });
    if (!removed.ok) throw new ServiceUnavailableException('No se pudo registrar la evidencia; limpieza pendiente');
  }
}
