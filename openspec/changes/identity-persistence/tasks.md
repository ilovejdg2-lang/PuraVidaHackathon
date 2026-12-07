## 1. Identidad y persistencia
- [x] 1.1 Publicar contratos compartidos, migración privada y control de acceso.
- [x] 1.2 Implementar Google mediante Supabase, perfil y conexión de Cavos en cliente.
- [x] 1.3 Preparar precarga reproducible y administración auditada.
## 2. Autorización y billeteras
- [x] 2.1 Implementar permisos por recurso y separación de funciones.
- [x] 2.2 Implementar prueba de control, protección contra repetición y designación.
- [x] 2.3 Añadir pruebas de API, persistencia, concurrencia y vector Cavos.
## 3. Integración y demo
- [ ] 3.1 Verificar acceso y reingreso con una cuenta Google real y confirmar la G-address en el entorno Cavos Testnet del equipo.
- [ ] 3.2 Backend 2 integra las políticas dentro de su transacción de necesidades y entregas. Backend 3 consume la designación y comprueba los roles efectivos del escrow.
- [ ] 3.3 Ensayar el aporte sin Nest, registrar hash confirmado y completar el recorrido con los módulos del equipo. Archivar el cambio tras reunir evidencia.

## 4. UI de cuenta (sin internals)
- [x] 4.1 Reescribir `apps/web/app/cuenta/AuthScreen.tsx`: solo OAuth Google, sin correo/contraseña/registro/recuperación, sin exponer env/Auth.js.
- [x] 4.2 Typecheck + lint de web verdes.
- [ ] 4.3 Verificación visual (Chrome DevTools MCP) de la pantalla sin sesión.
