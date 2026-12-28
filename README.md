# Controll

Casi todos sabemos cuánto le echamos de gasolina a la moto. Lo que casi nadie suma es el aceite, las llantas, las pastillas o el SOAT. Controll junta todo eso y responde una sola pregunta: **¿cuánto me cuesta de verdad cada kilómetro?**

La hice pensando en domiciliarios y en gente que trabaja con su moto, porque para ellos ese número decide si un viaje deja plata o no.

![Portada de Controll](docs/portada.webp)

## Qué se puede hacer

- Registrar hasta cinco motos, cada una con su foto.
- Anotar la gasolina, los repuestos y los pagos anuales, y ver el costo por kilómetro, día, mes y año.
- Actualizar un precio cuando cambia y ver enseguida cuánto subió o bajó el kilómetro.
- Saber qué papeles están por vencer.
- Publicar en el foro: fallas, rodadas, ventas y temas generales.
- Escribirle un mensaje directo a otra persona.
- Entrar como administrador para ver quién está registrado.

![Sección de gastos](docs/gastos.webp)

## Cómo se calcula

Cada gasto se convierte a costo por kilómetro y después se suma:

| Gasto | Cuenta |
| --- | --- |
| Gasolina | precio del galón ÷ kilómetros que rinde |
| Repuestos | precio ÷ kilómetros que dura |
| Pagos anuales | valor del año ÷ kilómetros recorridos en el año |

Por ejemplo, un aceite de $60.000 que se cambia cada 2.500 km cuesta $24 por kilómetro.

La cuenta la hace la API con lo que está guardado en ese momento. El resultado no se almacena, así que nunca queda desactualizado cuando cambia un precio.

## Con qué está hecha

- **Front:** React y Vite, con CSS propio.
- **API:** Node.js y Express.
- **Base de datos:** PostgreSQL en Neon.

```
CONTROLL/
├── controll/        front
├── controll-api/    API y tablas de la base de datos
└── docs/            imágenes de este README
```

## Cómo viajan y se guardan los datos

1. El front valida lo básico para avisar rápido, pero eso es solo comodidad. La API vuelve a revisar todo, porque cualquiera puede escribirle directamente sin pasar por la página.
2. Al iniciar sesión, la API entrega un token (JWT) que dura una hora. El navegador lo guarda en `sessionStorage` y lo envía en cada petición.
3. La API saca de ese token quién es la persona. Nunca acepta un id de usuario enviado desde el formulario.
4. Cada consulta de motos y gastos filtra por el dueño. Si alguien pide la moto de otro, recibe un 404, igual que si no existiera.
5. Todo queda en PostgreSQL, relacionado entre sí: al borrar una moto se van sus gastos y su foto, y al borrar un usuario se va todo lo suyo.

| Dato | Cómo queda guardado |
| --- | --- |
| Contraseña | Hash con bcrypt y salt. No se puede leer ni recuperar. |
| Mensajes directos | Cifrados con AES-256-GCM, con su propia clave. |
| Texto de publicaciones y respuestas | Cifrado con AES-256-GCM. |
| Título de las publicaciones | Texto normal. |
| Motos, repuestos y pagos | Texto normal. Solo los consulta su dueño. |
| Foto de la moto | En la base de datos. Se reduce en el navegador, y eso también elimina la ubicación que traen las fotos del celular. Solo la ve su dueño. |

## Decisiones de seguridad

- Consultas parametrizadas en toda la API, contra inyección SQL.
- Permisos por rol revisados en el servidor. Registrarse siempre crea un usuario normal.
- Límite de intentos en login y registro, y de publicaciones, respuestas y mensajes por hora.
- El login responde igual y tarda parecido si el correo no existe, para no revelar quién está registrado.
- Las fotos se reconocen por su contenido, no por el nombre del archivo.
- CORS abierto solo para el front y cabeceras de protección con Helmet.
- Las claves viven en variables de entorno, fuera del repositorio.

### Lo que todavía no hace

- **El cifrado no es de extremo a extremo.** Protege el contenido si alguien se lleva la base de datos, pero el servidor tiene la clave para poder mostrar los mensajes.
- **No verifica el correo**, así que alguien puede registrarse con uno que no es suyo.
- **No hay recuperación de contraseña** desde la página.
- El token está en `sessionStorage`. Una cookie `httpOnly` resistiría mejor un ataque XSS.

## Correrlo en tu computador

Necesitas Node.js 22 o superior y una base de datos PostgreSQL.

1. Crea las tablas ejecutando `controll-api/base-de-datos.sql` en tu base.
2. En `controll-api`, copia `.env.example` como `.env`, completa los valores y ejecuta:

   ```
   npm install
   npm run dev
   ```

3. En `controll`, copia `.env.example` como `.env` y ejecuta lo mismo en otra terminal.
4. Abre `http://localhost:5173`.

Para tener un administrador, regístrate y luego ejecuta en la base de datos:

```sql
UPDATE usuarios SET rol = 'admin' WHERE correo = 'tu_correo@ejemplo.com';
```

## Autor

José Antonio López, [@sixrosex48](https://github.com/sixrosex48)
