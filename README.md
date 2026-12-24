# contragenerator

Creador de Contraseñas by RodRRodRod

Página estática, sin dependencias ni instalación: abre `index.html` en el navegador.

- Longitud de 8 a 64 caracteres y tipos de carácter a elección.
- Azar criptográfico (`crypto.getRandomValues`).
- Todo pasa en el navegador: la contraseña no se envía ni se guarda.
- Puedes sumar un dato tuyo, que no cuenta para medir la fuerza.

## Archivos

- `generador.js`: crea la contraseña y calcula su fuerza.
- `index.js`: conecta la página con el generador.
- `simple.html`, `definido.html`, `datos.html`: redirigen a `index.html` para no romper enlaces viejos.

## Pruebas

Con Node 20 o más nuevo:

```bash
node --test
```

Fuentes: Atkinson Hyperlegible Next y Mono, con licencia SIL OFL (`fuentes/LICENSE.txt`).
