# Revisión técnica

La revisión parte del commit `0679c4f`. El proyecto contenía diez documentos HTML independientes, cuatro commits y ningún proceso de compilación. Cada página integra sus estilos y, según el caso, guiones, SVG, Canvas o audio. El calendario incorpora su ilustración y sus fuentes en el documento. La galería también contiene sus fotografías en el HTML.

## Revisión por experiencia

| Página original | Comportamiento y hallazgo | Resultado en el paquete |
| --- | --- | --- |
| [Calendario de Adviento](../Calendario.Adviento.html) | Las 24 puertas se habilitan según la fecha en Lima. El enlace de descarga apuntaba a `index.html`, que faltaba. Un sobre disponible abierto antes de medianoche podía conservar el texto de «hoy» después del cambio de día. | Descarga el propio documento y actualiza el diálogo al cambiar el día. Usa el mismo año (2026), huso horario, mensajes y claves de almacenamiento. |
| [Constelación](../Constelaci%C3%B3n.html) | Las estrellas abren cinco paneles y guardan el progreso. La apertura de la carta usaba dos temporizadores y sobrescribía el identificador del primero, por lo que cerrar el panel solo cancelaba el segundo. | La animación programa un paso a la vez. Cerrar el panel cancela el paso pendiente y volver a abrirlo recupera la carta desbloqueada. |
| [Cumpleaños feliz](../Cumplea%C3%B1os.feliz.html) | La entrada revela un sobre, una carta y el botón de abrazo. Los efectos ornamentales contemplan la preferencia de movimiento reducido. Usa Google Fonts con fuentes alternativas. | Conserva la experiencia y su ruta. |
| [Campo de girasoles](../FREE-CAMP.FLOWERS.html) | Las escenas se revelan al desplazarse. La capa de texto cubría el lienzo que recibía los clics y la inicialización dependía de `IntersectionObserver`. La animación seguía solicitando cuadros estando en pausa. El girasol especial podía iniciar secuencias superpuestas. | Los clics en los marcadores llegan a las flores. Las escenas se muestran aunque falte el observador, el lienzo cancela el cuadro al pausar y el girasol especial ejecuta una secuencia a la vez. |
| [Flores amarillas](../Flores.Amarilla-ByAlfredo.html) | Los botones de flor abren mensajes y actualizan el estado expandido. La página dibuja pétalos en Canvas. | Conserva la experiencia y su ruta. |
| [Flores amarillas, V2](../Flores_Amarillas_ByAlfredo.V2.html) | El mensaje adicional dependía de un evento JavaScript que cambiaba una clase CSS. | El mensaje usa `details` y `summary`, con activación por teclado y sin JavaScript. |
| [Jardín amarillo](../Jardin.Amarillo-ByAlfredo.html) | El sobre revela una carta y el jardín registra seis flores en la sesión. | Conserva la experiencia y su ruta. |
| [Un pequeño lugar](../Preview-Web.ByJamesito.html) | Los botones abren paneles, las estrellas muestran frases y un sintetizador reproduce sonido ambiental. La pista final usa `IntersectionObserver`. | Conserva la experiencia y su ruta. |
| [Un pedacito de ti](../UnPedacitodeTi.html) | La galería usaba clics sobre imágenes y un modal sin control de foco. Entrar solicitaba música de YouTube. | Las fotos tienen botones y un diálogo que cierra con Escape o con un botón y devuelve el foco. YouTube se carga al activar la música. |
| [Invitación](../propuesta_interactiva_james_rios.html) | El botón «No» esquivaba la interacción, Tailwind se cargaba en tiempo de ejecución y el copiado podía anunciar éxito pese al fallo. Reiniciar conservaba el plan anterior. | «Sí» y «No» son accionables. La elección de plan tiene estado accesible, el copiado informa el resultado y admite selección manual, y reiniciar restaura el plan inicial. Tailwind se compila localmente. El confeti termina por sí solo y respeta el movimiento reducido. |

## Compilación y verificación

- `scripts/publicar.mjs` prepara las páginas y los recursos en un directorio temporal. Las correcciones se aplican a las copias generadas bajo sus rutas originales. La compilación falla si cambian los fragmentos esperados y deja el resultado en `dist/` tras completarse. Para otra salida, ejecuta `npm run build -- dist-nuevo`.
- Para verificar la salida predeterminada, ejecuta `npx playwright install chromium` y `npm test` tras compilar. Las pruebas usan Chromium, un servidor local bajo una subruta y bloquean las conexiones externas. Comprueban el catálogo, el calendario, la galería, la invitación y las interacciones de las demás páginas.
- El paquete de Actions contiene solo los archivos para servir por HTTP. Descomprímelo y sirve el directorio que contiene `index.html`. El artefacto tiene una retención configurada de 30 días. El repositorio conserva su acceso privado.
- Las fuentes de Google en algunas páginas usan alternativas locales cuando falla la conexión. La música de la galería requiere acceso a YouTube. El desbloqueo del calendario se calcula en el navegador con su reloj y la zona horaria de Lima. Las cartas se incluyen en el HTML.
