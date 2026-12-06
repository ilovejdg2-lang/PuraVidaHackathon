import { Injectable } from '@nestjs/common';

/**
 * Puerto de autenticación. El dominio/controllers dependen de esta interfaz,
 * no del proveedor concreto (adapter). Implementado hoy por `AuthJsSession`
 * (Auth.js v5 + GitHub).
 */
@Injectable()
export abstract class SessionSubject {
  abstract subject(header?: string): Promise<string>;
}
