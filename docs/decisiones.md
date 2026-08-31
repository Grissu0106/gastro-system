# Registro de decisiones técnicas

Este documento registra las decisiones de diseño e implementación tomadas
durante el desarrollo, junto con el motivo de cada una.

El objetivo es que cualquier persona que retome el proyecto —o la propia autora
dentro de unos meses— pueda entender **por qué** el sistema es como es, y no
solo cómo es. Una decisión sin su justificación es indistinguible de un
descuido.

Cada entrada sigue el formato: **contexto** (qué problema había),
**decisión** (qué se hizo) y **consecuencias** (qué implica).

| Estado | Significado |
|---|---|
| Implementada | La decisión ya está aplicada en el código |
| Aceptada | Decidida, pendiente de implementar |
| Pendiente | Identificada, sin resolver aún |

---

## ADR-001 · Declarar dependencias en lugar de versionar el entorno virtual

**Estado:** Implementada

### Contexto

El repositorio tenía dos entornos virtuales versionados (`venv/` en la raíz y
`backend/venv/`), sumando más de 4.000 archivos y 815.000 líneas.

Al intentar ejecutarlos en otra máquina se comprobó que **no funcionaban**: los
scripts de un entorno virtual contienen rutas absolutas de la computadora donde
fue creado. El entorno subido apuntaba a una ruta que no existe en ningún otro
equipo.

Además, el entorno de la raíz estaba vacío —solo contenía `pip`— y no lo usaba
nadie.

### Decisión

Retirar ambos entornos del control de versiones y declarar las dependencias en
`backend/requirements.txt` con versiones fijadas. Cada desarrollador crea su
entorno localmente con `pip install -r requirements.txt`.

Las versiones se extrajeron de los metadatos de `site-packages` del entorno
versionado, ya que este no era ejecutable.

### Consecuencias

- El repositorio pasó de 4.101 a 33 archivos versionados.
- El entorno es reproducible en cualquier máquina y sistema operativo.
- Se requiere un paso adicional de instalación, documentado en el README.
- Las versiones quedan fijadas: una actualización es ahora un cambio explícito
  y revisable, no un efecto secundario silencioso.

---

## ADR-002 · Rotar credenciales en lugar de reescribir el historial

**Estado:** Aceptada — requiere acción de la autora

### Contexto

Los archivos `.env` estaban versionados y publicados en un repositorio público.
Contenían la contraseña real de PostgreSQL y la clave de firma de los tokens
JWT.

Retirar un archivo del control de versiones **no lo elimina del historial**:
sigue siendo recuperable desde cualquier commit anterior.

Existían dos caminos:

1. Reescribir el historial con `git filter-repo` para purgar los archivos.
2. Rotar las credenciales y dejar el historial intacto.

### Decisión

Rotar las credenciales, sin reescribir el historial.

Reescribir el historial obliga a un `force-push` y a que cualquier persona con
un clon existente lo descarte y vuelva a clonar. En un proyecto académico con
una autora principal, el riesgo de romper su copia local supera el beneficio de
limpiar unos secretos que, una vez rotados, dejan de servir para nada.

La regla general se mantiene: **una credencial publicada se considera
comprometida de forma permanente.** Lo que la neutraliza es rotarla, no
esconderla.

### Consecuencias

- Las credenciales antiguas siguen siendo visibles en el historial y deben
  tratarse como públicas de forma definitiva.
- Es obligatorio rotar la contraseña de PostgreSQL y generar un `SECRET_KEY`
  nuevo. Mientras no se haga, el sistema sigue expuesto.
- Si la contraseña se reutilizaba en otros servicios, también debe cambiarse
  allí.
- El repositorio conserva su tamaño histórico (unos 23 MB).
- `.gitignore` impide que vuelva a ocurrir, y `.env.example` documenta las
  variables necesarias sin exponer valores.

> **Efecto secundario a tener en cuenta.** Al dejar de versionar un archivo, git
> lo borra del directorio de trabajo la primera vez que se cambia a una rama
> donde ya no está versionado. Es lo que ocurrió con `backend/.env` durante esta
> limpieza: no se perdió nada, porque su contenido seguía en el historial y la
> plantilla permite reconstruirlo, pero conviene saberlo para no confundirlo con
> un fallo.

---

## ADR-003 · Sustituir SHA-256 por bcrypt en el hash de contraseñas

**Estado:** Implementada

### Contexto

Las contraseñas se almacenaban con `hashlib.sha256(contrasena.encode())`, sin
salt.

SHA-256 es una función de hash de propósito general, diseñada para ser
**rápida**. Esa velocidad, que es una virtud para verificar la integridad de un
archivo, es un defecto para almacenar contraseñas: permite a un atacante probar
miles de millones de combinaciones por segundo.

La ausencia de salt agrava el problema. Dos usuarios con la misma contraseña
producen el mismo hash, y cualquier hash puede buscarse directamente en tablas
precomputadas disponibles públicamente.

### Decisión

Usar **bcrypt**, que fue diseñado específicamente para contraseñas: incorpora
salt automáticamente y tiene un factor de coste configurable que lo mantiene
deliberadamente lento.

`bcrypt` ya estaba instalado entre las dependencias del proyecto, simplemente no
se utilizaba.

### Consecuencias

- Los hashes existentes en `gastro_db` dejan de ser válidos. Los usuarios de
  prueba deben recrearse; son datos de desarrollo, no hay pérdida real.
- La verificación de contraseña pasa a costar unos cientos de milisegundos.
  Esa lentitud es intencional y es precisamente lo que aporta la seguridad.

---

## ADR-004 · Restringir la asignación de rol en el registro público

**Estado:** Implementada

### Contexto

El endpoint `POST /auth/registro` tomaba el campo `rol` directamente del cuerpo
de la petición y lo guardaba sin validación alguna.

Cualquier persona con acceso a la API podía crear una cuenta de administrador
enviando el rol correspondiente. Es una escalada de privilegios que no requiere
ninguna herramienta especial.

El campo era además un texto libre: un valor mal escrito o con mayúsculas se
habría guardado sin error, generando roles inexistentes de forma silenciosa.

### Decisión

Tres medidas complementarias:

1. **El schema del registro público ya no incluye el campo `rol`.** No se trata
   de ignorarlo al procesarlo: el campo no existe en el contrato, de modo que
   enviarlo no tiene ningún efecto. El servidor asigna siempre `propietario`.
2. **Las cuentas con rol explícito se crean en `POST /auth/usuarios`**, que
   exige una sesión de administrador.
3. **El rol se valida contra la enumeración `RolUsuario`**, de modo que un valor
   no contemplado se rechaza con un error de validación.

Sobre el rol asignado por defecto: se eligió `propietario` y no el rol de menor
privilegio. Quien se registra por su cuenta lo hace para dar de alta su propio
negocio, así que un `empleado` sin negocio asociado sería una cuenta inservible.
Las cuentas de empleado las crea después el propietario, dentro de su negocio.

Lo que cierra la vulnerabilidad no es cuál sea el rol por defecto, sino que el
cliente haya dejado de poder elegirlo.

### Consecuencias

- El rol deja de ser algo que el cliente decide y pasa a ser algo que el
  servidor determina.
- Se necesita un primer administrador creado directamente en la base de datos o
  mediante un script de inicialización, ya que `/auth/usuarios` exige que ya
  exista uno.
- Un valor de rol mal escrito falla de inmediato y de forma visible, en lugar de
  guardarse y provocar un error incomprensible más adelante.

---

## ADR-005 · Migrar de Create React App a Vite

**Estado:** Implementada

### Contexto

El frontend se generó con Create React App (`react-scripts` 5.0.1). En el
momento de la auditoría contenía únicamente el código de ejemplo: no había
trabajo propio que preservar.

Dos problemas concretos:

- **Create React App está descontinuado.** No recibe mantenimiento ni parches
  de seguridad.
- `react-scripts` 5.0.1 es anterior a React 19, que es la versión declarada en
  `package.json`. Esa combinación no está soportada oficialmente y suele
  provocar conflictos de dependencias durante la instalación.

### Decisión

Migrar a **Vite**, que es la herramienta recomendada actualmente para
aplicaciones React nuevas.

El momento es el más barato posible: al no existir código propio, la migración
no puede romper nada.

### Consecuencias

- Se elimina una herramienta sin mantenimiento del proyecto.
- Desaparece el riesgo de conflictos entre React 19 y el sistema de build.
- El arranque del servidor de desarrollo y la recarga en caliente son
  notablemente más rápidos.
- El comando de desarrollo pasa de `npm start` a `npm run dev`. Vite usa el
  puerto 5173 por defecto; se fijó el 3000 en `vite.config.ts` para no alterar
  la configuración de CORS del backend.
- Desaparecen los archivos que generaba Create React App y que el proyecto no
  usaba: `reportWebVitals.ts`, `setupTests.ts`, `react-app-env.d.ts`, el logo de
  ejemplo y su prueba asociada.
- El punto de entrada `index.html` pasa de `public/` a la raíz del frontend, que
  es donde Vite lo espera, y carga `src/main.tsx` como módulo.
- El `package-lock.json` se regenera por completo: el anterior correspondía al
  árbol de dependencias de Create React App, con más de 1.500 paquetes.

---

## ADR-006 · Estilos propios sin librería de componentes

**Estado:** Aceptada

### Contexto

Para la interfaz había que elegir entre escribir CSS propio o incorporar una
librería como Tailwind o Material UI.

### Decisión

Escribir CSS propio, sin librería de componentes.

### Consecuencias

- No se agrega configuración ni dependencias adicionales al proyecto.
- En una defensa académica, cada dependencia es algo que hay que saber
  justificar. Menos piezas externas significa un proyecto más fácil de explicar
  y de defender.
- Construir cada componente cuesta más tiempo que usar uno prefabricado.
- Si más adelante el volumen de interfaz lo justifica, incorporar una librería
  sigue siendo posible.

---

## ADR-007 · Migrar a Alembic para el esquema de base de datos

**Estado:** Pendiente

### Contexto

Las tablas se crean con `Base.metadata.create_all(bind=engine)` al arrancar la
aplicación. Este método crea las tablas que no existen, pero **no modifica las
que ya existen**.

En cuanto se agregue una columna a un modelo, el cambio no se reflejará en una
base de datos que ya tenga esa tabla creada. El síntoma habitual es un error de
columna inexistente que no se corresponde con el código, y que suele resolverse
borrando la base de datos entera.

`alembic` ya figura entre las dependencias del proyecto, pero no está
inicializado.

### Decisión

Pendiente. Se plantea adoptar Alembic antes de que el modelo de datos crezca,
previsiblemente al incorporar las tablas de ventas e inventario.

### Consecuencias

- Mientras tanto, cualquier cambio en un modelo existente requiere ajustar la
  tabla manualmente o recrear la base de datos.
- Cuanto más se demore, más tablas habrá que incorporar a la migración inicial.

---

## ADR-008 · Centralizar la configuración y no definir valores por defecto para los secretos

**Estado:** Implementada

### Contexto

Las variables de entorno se leían con `os.getenv` desde varios archivos, cada
uno con su propia llamada a `load_dotenv` y sus propios valores por defecto.

El caso más grave estaba en las rutas de autenticación:

```python
SECRET_KEY = os.getenv("SECRET_KEY", "secreto123")
```

Si el archivo `.env` faltaba o la variable estaba mal escrita, la aplicación
arrancaba con normalidad y firmaba todos los tokens con un secreto presente en
el código fuente. Cualquiera con acceso al repositorio podía falsificar un token
válido para cualquier usuario y cualquier rol.

Un valor por defecto convierte un error de configuración —que se detecta al
instante— en una vulnerabilidad silenciosa que puede pasar inadvertida
indefinidamente.

### Decisión

Concentrar la lectura de variables de entorno en `app/config.py`, y hacer que
`DATABASE_URL` y `SECRET_KEY` sean obligatorias: si falta cualquiera de las dos,
el arranque se detiene con un mensaje que indica exactamente qué falta y cómo
resolverlo.

Se conservan valores por defecto únicamente donde no tienen implicaciones de
seguridad, como el algoritmo de firma o la vigencia del token.

### Consecuencias

- Una configuración incompleta impide arrancar, en lugar de producir un sistema
  aparentemente funcional pero inseguro.
- El error aparece en el arranque y señala la causa, en vez de manifestarse más
  tarde como un fallo sin relación aparente.
- Los orígenes permitidos por CORS pasan a ser configurables, de modo que
  desplegar el frontend en otra dirección no obliga a modificar el código.
- Se eliminó además una instrucción `print` que mostraba `DATABASE_URL`
  completa, con usuario y contraseña, en la consola en cada arranque.

---

## ADR-009 · PostgreSQL en un contenedor propio para desarrollo

**Estado:** Implementada

### Contexto

Al intentar conectar el backend con la base de datos apareció un fallo de
autenticación. La causa no era la contraseña: en el puerto 5432 del equipo no
había ninguna base de datos del proyecto, sino **el PostgreSQL de otro proyecto
sin relación**, ejecutándose en un contenedor Docker.

Ese servidor ni siquiera tenía el rol `postgres` que esperaba la cadena de
conexión, de modo que ninguna contraseña habría funcionado.

El diagnóstico inicial fue equivocado: se atribuyó el fallo a una rotación de
contraseña a medio hacer, y la corrección propuesta —un `ALTER USER` sobre el
rol `postgres`— habría cambiado la contraseña del servidor del otro proyecto y
lo habría dejado inservible. Conviene dejarlo registrado: ante un fallo de
autenticación, lo primero es confirmar **contra qué servidor** se está hablando,
antes de tocar credenciales.

### Decisión

Definir un contenedor propio para gastro-system en `backend/docker-compose.yml`,
publicado en el **puerto 5433** del equipo anfitrión para no competir con lo que
ya ocupe el 5432.

Los datos se guardan en un volumen con nombre, de modo que sobreviven a
`docker compose down` y solo se pierden con `docker compose down -v`.

Las credenciales del contenedor se leen de `backend/.env`. El archivo de
composición no define valores por defecto para ellas: si falta alguna, el
comando se detiene indicando cuál, en coherencia con el ADR-008.

### Consecuencias

- La base de datos del proyecto queda aislada. Borrar o recrear el contenedor de
  otro proyecto no afecta a gastro-system, y viceversa.
- El entorno es reproducible: `docker compose up -d` levanta la misma base en
  cualquier equipo, sin instalación manual ni pasos de configuración.
- Se agrega Docker como requisito para esta forma de trabajo. Sigue siendo
  posible usar una instalación nativa de PostgreSQL; en ese caso solo hay que
  ajustar `DATABASE_URL` y no hace falta el archivo de composición.
- La contraseña aparece en dos lugares de `.env`: dentro de `DATABASE_URL` y en
  `POSTGRES_PASSWORD`. Es una duplicación consciente. Derivar una de la otra
  ocultaría de dónde sale cada valor, y en un proyecto que se va a defender ante
  un jurado la claridad vale más que ahorrar una línea. El archivo advierte que
  ambas deben coincidir.

---

## ADR-010 · Script de usuarios de prueba

**Estado:** Implementada

### Contexto

Tras migrar a bcrypt (ADR-003), las cuentas creadas anteriormente quedaron con
un hash inservible: existen en la base pero no pueden iniciar sesión.

Para desarrollar el login del frontend hace falta poder entrar con credenciales
conocidas, y crearlas a mano en cada equipo o cada vez que se recrea la base es
una fuente de errores.

### Decisión

Agregar `backend/scripts/crear_usuarios_prueba.py`, que crea una cuenta por cada
uno de los tres roles con contraseñas conocidas. Con `--reiniciar` vacía primero
la tabla de usuarios.

El script se niega a ejecutarse si `DATABASE_URL` no apunta a `localhost`, para
que no pueda usarse por descuido contra un servidor real.

### Consecuencias

- Cualquier persona puede dejar la base en un estado conocido con un solo
  comando, y sabe con qué credenciales entrar.
- Las contraseñas de prueba están escritas en el repositorio. Es deliberado:
  no protegen nada, solo sirven en local, y la comprobación de anfitrión impide
  que lleguen a otro entorno.
- `--reiniciar` borra todos los usuarios. Es destructivo por diseño y por eso no
  es el comportamiento por defecto.

> **Lección registrada.** La primera versión del script usó correos con el
> dominio `.local`. Los usuarios se creaban sin error, pero era imposible
> iniciar sesión con ellos: `email-validator` rechaza los dominios de uso
> reservado, así que el login fallaba en la validación con un `422` antes de
> llegar a comprobar la contraseña.
>
> La causa de fondo es que el script escribe directamente en la base de datos y
> se salta la validación de la API. Por eso ahora valida los datos con el mismo
> schema que usan los endpoints antes de insertar nada: si un usuario de prueba
> no podría iniciar sesión, el script se detiene en lugar de crear cuentas
> inservibles.

---

## ADR-011 · Importes con Numeric y total calculado en el servidor

**Estado:** Implementada

### Contexto

El módulo de ventas maneja dinero, y hay dos formas habituales de equivocarse
con eso.

La primera es el tipo de dato. Un `Float` no puede representar exactamente la
mayoría de los valores decimales: en coma flotante, `0.1 + 0.2` no da `0.3`.
Sobre miles de operaciones ese desvío se acumula hasta producir totales que no
cuadran con la suma hecha a mano, y esa es exactamente la clase de error que
destruye la confianza en un sistema de gestión.

La segunda es de dónde sale el total. Si el cliente lo envía en el cuerpo de la
petición, puede enviar cualquier cosa: tres unidades a 35,50 con un total de
0,01. Lo mismo vale para el `usuario_id`, que permitiría atribuir una venta a
otra persona.

### Decisión

Usar `Numeric` en la base de datos y `Decimal` en los schemas, nunca `Float`.

Calcular el total en el servidor a partir de la cantidad y el precio, y tomar
el usuario del token. Ninguno de los dos figura en el schema de entrada, de
modo que enviarlos no tiene efecto alguno.

El precio unitario se guarda en cada venta en lugar de consultarse de un
catálogo: los precios cambian, y una venta pasada debe conservar el importe con
el que realmente se cobró.

### Consecuencias

- Los importes son exactos y las sumas cuadran con el cálculo manual.
- El total registrado no depende de lo que envíe el cliente.
- Los valores llegan al frontend como números de JSON. Para los importes de un
  emprendimiento gastronómico la precisión de JavaScript es suficiente; si el
  sistema creciera hasta manejar cifras grandes, habría que transmitirlos como
  texto y operarlos con una biblioteca decimal.
- Al mostrar los importes se usa el formato de Bolivia (`es-BO`, moneda `BOB`),
  con la coma como separador decimal.
