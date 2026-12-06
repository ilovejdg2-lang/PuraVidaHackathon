# Neon — OpenTofu (scaffold)

Aprovisiona un proyecto Neon vía la REST API usando el provider `external`
(`curl` + `python3`). No es un provider nativo de Neon (no existe uno de primer
partido maduro); es un scaffold funcional para la creación inicial.

## Uso

```bash
cd infra/neon/opentofu
tofu init
export NEON_API_KEY="nt_..."   # requerido: el provider external la lee del entorno
tofu plan -var neon_api_key="$NEON_API_KEY"
tofu apply -var neon_api_key="$NEON_API_KEY"
```

> El provider `external` no acepta un bloque `environment`; `NEON_API_KEY` debe
> estar exportada en el entorno al correr `tofu plan/apply`. Con placeholder, el
> `plan` falla al ejecutar `create_project.sh` (401/red) — esperado.

## Outputs

- `neon_project_id`, `neon_project_name`: identificadores del proyecto.
- `neon_connection_uri_placeholder`: plantilla de `DATABASE_URL` (editar password).

## Notas

- El script solo crea el **proyecto** (branch/database/roles se crean después vía
  API o se gestionan aparte). El shape de respuesta se extrae de forma defensiva.
- La verificación en vivo requiere un proyecto real y la API key; queda pendiente de
  credenciales.
- Si aparece un provider de Neon maduro (Terraform/OpenTofu), reemplazar este
  scaffold por ese provider.
