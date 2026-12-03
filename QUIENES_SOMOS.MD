# Quiénes somos

## Sobre el proyecto

**tick** es una plataforma digital para descubrir, publicar y gestionar eventos de recreación en el Valle del Mezquital. El proyecto nace con la intención de acercar a la comunidad las ferias patronales, bailes, palenques, charreadas y otras actividades culturales y de entretenimiento de la región, mediante una experiencia sencilla, accesible y confiable..

Nuestra propuesta combina una plataforma web con una futura aplicación móvil para conectar a dos tipos de usuarios:

- **Compradores**, que podrán consultar eventos, conocer sus detalles y adquirir sus boletos con anticipación.
- **Organizadores**, que podrán publicar sus eventos, administrar la disponibilidad de boletos y llegar a personas interesadas en asistir.

El nombre visible de la propuesta es **SmarTickets**, mientras que el repositorio y el desarrollo técnico se organizan bajo el nombre **tick**.

## El problema que buscamos resolver

Actualmente, la venta de boletos para muchos eventos se realiza mediante formatos físicos. Este modelo presenta dificultades importantes:

- Los boletos pueden copiarse o revenderse con facilidad.
- El organizador tiene un control limitado sobre las entradas disponibles y las ventas.
- Las personas que deciden asistir el mismo día del evento suelen enfrentar largas filas en taquilla.
- La información sobre eventos, horarios, ubicaciones y precios se encuentra dispersa o no siempre está disponible de manera confiable.
- Los organizadores locales tienen pocas herramientas digitales para promocionar sus actividades y administrar su operación.

Ante esta situación, buscamos construir una solución tecnológica que agilice la compra, mejore la organización de los eventos y ayude a reducir los riesgos asociados con la falsificación y la reventa de boletos.

## Nuestra solución

tick propone una plataforma web y móvil de venta y gestión de boletos digitales. La solución permitirá:

1. **Publicar eventos** con nombre, categoría, fecha, hora, ubicación, descripción, precio y cantidad de boletos.
2. **Mostrar información confiable y centralizada** sobre las actividades disponibles en el Valle del Mezquital.
3. **Permitir la compra anticipada**, reduciendo la dependencia de la taquilla el día del evento.
4. **Generar boletos digitales verificables**, con el objetivo de dificultar su falsificación y facilitar el control de acceso.
5. **Dar herramientas a los organizadores** para administrar inventario, precios y disponibilidad.
6. **Ofrecer una experiencia multiplataforma**, disponible desde un navegador web y, posteriormente, desde una aplicación móvil.

La plataforma se está diseñando para que la web y la aplicación móvil utilicen los mismos datos y servicios. De esta manera, un evento creado desde un canal podrá consultarse desde el otro sin duplicar la información.

## Qué estamos construyendo

El proyecto cuenta con una base técnica orientada a crecer de manera rápida y ordenada:

- **Frontend web:** HTML, CSS y JavaScript, con Bootstrap para la interfaz y Leaflet para mostrar ubicaciones.
- **Backend:** Node.js y Express, responsable de exponer la API y procesar las solicitudes de la plataforma.
- **Base de datos:** MongoDB Atlas, utilizada para almacenar la información de los eventos.
- **Aplicación móvil:** React Native con Expo, planeada para consumir la misma API que la plataforma web.
- **Comunicación:** servicios REST mediante JSON, evitando que los clientes se conecten directamente con la base de datos.

En el estado actual ya se contempla la consulta y creación de eventos mediante los endpoints `GET /api/events` y `POST /api/events`. También existe una interfaz web con secciones para compradores y organizadores, información de eventos, publicación de eventos y contacto.

## Nuestro equipo

Somos un equipo de desarrollo comprometido con crear una herramienta útil para la comunidad del Valle del Mezquital. Trabajamos de manera colaborativa en las distintas áreas necesarias para llevar la idea desde su planteamiento hasta una solución funcional:

- **Análisis y definición del producto:** identificamos las necesidades de compradores y organizadores, así como las características prioritarias de la plataforma.
- **Diseño de experiencia e interfaz:** construimos una navegación clara, accesible y enfocada en que encontrar o publicar un evento sea sencillo.
- **Desarrollo frontend:** implementamos la página web y las interfaces que permiten consultar información y registrar eventos.
- **Desarrollo backend:** creamos la API, las rutas y la lógica necesaria para conectar las aplicaciones con la información almacenada.
- **Gestión de datos:** diseñamos el modelo de eventos y la conexión segura con MongoDB Atlas.
- **Desarrollo móvil:** planificamos la aplicación en React Native y Expo para ampliar el acceso desde teléfonos móviles.
- **Pruebas, despliegue y mejora continua:** validamos los flujos principales, preparamos el despliegue y atendemos las mejoras que surjan de la experiencia de los usuarios.

Este documento describe al equipo por sus responsabilidades porque la información pública disponible del repositorio no incluye una lista nominal de integrantes. Los nombres, perfiles y funciones específicas pueden agregarse cuando el equipo decida hacerlos públicos.

## Qué estamos buscando lograr

Nuestro objetivo es desarrollar un servicio confiable, rápido y cercano a las necesidades de la región. Para ello, buscamos:

- Convertirnos en un punto de referencia para consultar eventos de recreación del Valle del Mezquital.
- Facilitar a los organizadores la promoción y administración de sus eventos sin procesos complicados.
- Reducir la falsificación y la reventa mediante boletos digitales verificables.
- Disminuir las filas y los tiempos de espera con la venta anticipada.
- Mejorar la información disponible para que cada asistente pueda decidir con claridad a qué evento acudir.
- Impulsar la adopción de herramientas digitales por parte de organizadores locales.
- Construir una base tecnológica escalable que pueda crecer junto con la comunidad y sus eventos.

## Próximos pasos

Para avanzar desde el prototipo actual hacia una solución completa, el proyecto contempla las siguientes etapas:

1. Completar la aplicación móvil con listado y detalle de eventos.
2. Integrar los servicios de consulta y creación de eventos en la aplicación.
3. Implementar autenticación y separación de permisos para compradores y organizadores.
4. Incorporar el proceso de compra y los mecanismos de pago correspondientes.
5. Diseñar la generación y validación de boletos digitales.
6. Añadir controles de acceso y validación de boletos en el lugar del evento.
7. Mejorar el manejo de errores, estados de carga y disponibilidad.
8. Desplegar el backend en un entorno público y generar la aplicación móvil para distribución.
9. Realizar pruebas con organizadores y asistentes de la región para validar el modelo de negocio y ajustar la experiencia.

## Nuestro compromiso

Queremos que la tecnología ayude a que las personas disfruten más de sus eventos y a que los organizadores tengan mayor control sobre sus ventas. Por eso, desarrollamos tick con una visión centrada en la confianza, la accesibilidad, la identidad regional y la mejora continua.

Más que vender boletos, buscamos facilitar el encuentro entre los eventos del Valle del Mezquital y las personas que desean vivirlos.
