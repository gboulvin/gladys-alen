# Purificadores Alen

Controla y supervisa tus purificadores de aire Alen desde Gladys, a través de la nube.

## Instalación

1. En Gladys, abre **Integraciones** y luego la tienda de integraciones externas.
2. Busca **Alen** y haz clic en **Instalar**.
3. Espera a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Los purificadores Alen son dispositivos Tuya, accesibles a través de la nube de Tuya:

1. Crea un proyecto gratuito en la [plataforma Tuya IoT](https://iot.tuya.com) y vincula tu cuenta de la app Alen.
2. En la pestaña **Configuración** de la integración, introduce el **Access ID** y el **Access Secret** del proyecto, elige su **centro de datos** y enumera los **identificadores de dispositivo** de tus purificadores (separados por comas).
3. Guarda y pulsa **Probar la conexión**.

Opcional: el intervalo de actualización (mínimo un minuto) y el umbral de PM2.5 del disparador «Calidad del aire deficiente».

## Uso

Cada identificador se convierte en un purificador en Gladys, con su **encendido**, **velocidad del ventilador** (baja, media, alta), **PM2.5** y **bloqueo infantil**. Añádelos a tus paneles desde la pestaña Descubrimiento.

## Escenas y paneles

- **Disparadores**: _Calidad del aire deficiente_ (el PM2.5 superó tu umbral) y _Purificador inalcanzable_.
- **Acciones**: _Ajustar un purificador_ (encendido, velocidad) y _Actualizar los purificadores_.
- **Widget**: _Purificadores Alen_ muestra el PM2.5, el encendido y la conexión de cada purificador, con un botón de actualizar.

## Limitaciones

Los códigos de datos siguen el estándar de Tuya para purificadores (`switch`, `speed`, `pm25`, `child_lock`). Un modelo con otros códigos puede mostrar valores ausentes. Acceso solo por la nube.

## Ayuda

¿Una pregunta o un problema? Pregunta en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abre una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-alen/issues).
