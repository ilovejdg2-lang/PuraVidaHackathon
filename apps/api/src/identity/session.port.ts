import { Injectable } from '@nestjs/common';

/**
 * Puerto de autenticación. El dominio/controllers dependen de esta interfaz,
 * no del proveedor concreto (adapter). Implementado hoy por `SupabaseSession`
 * y, en la migración a Auth.js, por `AuthJsSession`.
 */
@Injectable()
export abstract class SessionSubject {
  abstract subject(header?: string): Promise<string>;
}
