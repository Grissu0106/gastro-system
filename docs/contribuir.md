# Guía de contribución

Convenciones de trabajo del proyecto: cómo nombrar las ramas, cómo escribir los
commits y cómo integrar los cambios.

El objetivo no es la formalidad por sí misma. Un historial ordenado permite
responder preguntas que aparecen siempre: cuándo se introdujo un error, por qué
se tomó cierta decisión, qué cambió entre dos entregas.

---

## Flujo de trabajo

El desarrollo nunca ocurre directamente sobre `main`. Cada tarea vive en su
propia rama y se integra cuando está terminada.

### 1. Partir de `main` actualizado

```bash
git checkout main
git pull
```

### 2. Crear la rama de trabajo

```bash
git checkout -b feat/registro-ventas
```

### 3. Trabajar en commits pequeños

Cada commit debe dejar el proyecto en un estado coherente. Si un cambio no se
puede describir en una sola frase, probablemente son dos commits.

### 4. Integrar en `main` mediante rebase

```bash
git checkout main
git rebase feat/registro-ventas
```

El rebase reaplica los commits de la rama sobre `main`, produciendo un historial
lineal. A diferencia del merge, no genera un commit de fusión que no aporta
información.

### 5. Eliminar la rama ya integrada

```bash
git branch -d feat/registro-ventas
```

Las ramas integradas dejan de tener utilidad. Conservarlas solo dificulta
distinguir cuáles siguen activas.

---

## Nombres de rama

Formato: `tipo/descripcion-corta`

El tipo coincide con el del commit principal de la rama. La descripción va en
minúsculas y separada por guiones.

| Ejemplo | Contenido |
|---|---|
| `feat/login-frontend` | Pantalla de login en React |
| `fix/seguridad-autenticacion` | Corrección del hash de contraseñas |
| `docs/documentacion-inicial` | README y documentación técnica |
| `chore/higiene-repositorio` | Limpieza de archivos versionados |

---

## Convención de commits

El proyecto usa **Conventional Commits**, con los mensajes redactados en
español.

```
tipo: descripcion en minusculas y en presente

Cuerpo opcional que explica el motivo del cambio.
```

### Tipos

| Tipo | Cuándo usarlo |
|---|---|
| `feat` | Nueva funcionalidad visible para el usuario |
| `fix` | Corrección de un error o de un fallo de seguridad |
| `docs` | Cambios que solo afectan a documentación |
| `refactor` | Reorganización de código sin cambiar su comportamiento |
| `chore` | Configuración, dependencias, mantenimiento del repositorio |
| `test` | Añadir o corregir pruebas |
| `style` | Formato, espaciado, sin impacto en el comportamiento |

### Reglas del asunto

- En minúsculas, sin punto final.
- En presente: `agregar`, no `agregado` ni `agrega`.
- Describe **qué hace el commit**, no qué archivos toca.
- Idealmente hasta 72 caracteres.

### Ejemplos

```
feat: agregar pantalla de login con validacion de campos
fix: reemplazar hash sha256 por bcrypt en contrasenas
docs: documentar los endpoints de autenticacion
chore: eliminar entornos virtuales del control de versiones
refactor: extraer cliente http a un modulo reutilizable
```

Comparación de un mismo cambio:

| | Mensaje |
|---|---|
| Evitar | `cambios` · `arreglos varios` · `update auth.py` |
| Preferir | `fix: rechazar el registro con un rol no permitido` |

El primero obliga a abrir el commit para saber qué pasó. El segundo lo dice.

### El cuerpo del mensaje

El asunto dice qué cambió; el cuerpo dice **por qué**. Es opcional, pero vale la
pena cuando la razón no es evidente a partir del código:

```
fix: restringir la asignacion de rol en el registro publico

El endpoint tomaba el rol directamente del cuerpo de la peticion, lo
que permitia a cualquiera crear una cuenta de administrador.

El registro publico asigna ahora el rol de menor privilegio.
```

Las decisiones de mayor alcance se registran además en
[decisiones.md](decisiones.md).

---

## Qué no debe subirse al repositorio

`.gitignore` ya cubre estos casos, pero conviene tenerlos presentes:

| Elemento | Motivo |
|---|---|
| `.env` | Contiene credenciales reales |
| `venv/`, `.venv/` | No es portable entre máquinas; se declara en `requirements.txt` |
| `node_modules/` | Se reconstruye con `npm install` |
| `__pycache__/`, `*.pyc` | Bytecode que Python regenera solo |
| `build/`, `dist/` | Artefactos generados |

Antes de cada commit conviene revisar qué se está incluyendo:

```bash
git status
```

Si aparece algo de esta lista, no debe añadirse.

---

## Antes de dar una tarea por terminada

- El backend arranca sin errores: `uvicorn app.main:app --reload`
- El frontend compila sin errores
- No hay credenciales ni rutas absolutas en el código
- Los archivos nuevos que deban ignorarse están en `.gitignore`
- Los mensajes de commit siguen la convención
- Si se tomó una decisión técnica relevante, está registrada en
  [decisiones.md](decisiones.md)
