# contragenerator

Creador de Contraseñas by RodRRodRod

Página estática, sin dependencias ni instalación: abre `index.html` en el navegador.

- Longitud de 8 a 64 caracteres y tipos de carácter a elección.
- Modo frase: palabras en español fáciles de recordar.
- Incluye ñ, tildes y otros caracteres, y se pueden quitar si un sitio no los acepta.
- Azar criptográfico (`crypto.getRandomValues`).
- Todo pasa en el navegador: la contraseña no se envía ni se guarda. Solo se recuerdan las opciones.
- Puedes sumar un dato tuyo, que no cuenta para medir la fuerza.

## Archivos

- `generador.js`: crea la contraseña y calcula su fuerza.
- `palabras.js`: 2048 palabras en español (lista BIP39, licencia ISC).
- `index.js`: conecta la página con el generador.
- `simple.html`, `definido.html`, `datos.html`: redirigen a `index.html` para no romper enlaces viejos.

Al cambiar un `.js` o `.css`, sube el número de `?v=` en `index.html` para que nadie vea una versión vieja.

## Pruebas

Con Node 20 o más nuevo:

```bash
node --test
```

Fuentes: Atkinson Hyperlegible Next y Mono, con licencia SIL OFL (`fuentes/LICENSE.txt`).

## Una ficha

<details>
<summary>Alguien la dejó aquí</summary>

Tiene grabado un **1**. Va en medio.

La última está debajo de [la mesa de Circunferencia](https://rod-rod-rod.github.io/Rod-Rod-Rod/repos.html#desarrollo).
</details>
