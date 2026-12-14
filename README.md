# VoiceForm IA — Captura de Voz a Formulario (Mobile-First)

Aplicación web full-stack construida con **Next.js, TypeScript, Tailwind CSS y OpenAI** diseñada específicamente para smartphones. Permite que una persona hable con naturalidad para llenar y actualizar un formulario estructurado de forma incremental.

## Arquitectura Técnica

1. **Captura de Audio Multiplataforma (`src/hooks/useAudioRecorder.ts`)**
   - Detecta dinámicamente el códec soportado por el dispositivo (`audio/mp4` / `aac` en **Safari iOS** y `audio/webm;codecs=opus` en **Chrome Android**).
   - Incluye `WakeLock` para evitar que la pantalla del celular se apague mientras la persona habla y medidor de onda en tiempo real.
   - Incluye **fallback de grabadora nativa del sistema** (`<input type="file" accept="audio/*" capture>`) y entrada de texto para entornos sin HTTPS.
2. **Transcripción + Extracción Estructurada (`src/app/api/voice-to-form/route.ts`)**
   - **Paso 1 (Speech-to-Text)**: Transcribe el audio en español con `gpt-transcribe` (con respaldo automático a `gpt-4o-transcribe`).
   - **Paso 2 (Structured Outputs)**: Usa `gpt-4o-mini` con `json_schema` (`strict: true`) para extraer campos, normalizar correos/montos/fechas relativas y **fusionar incrementalmente** nuevas grabaciones sin borrar lo ya completado.
3. **Esquema Único Personalizable (`src/lib/form-schema.ts`)**
   - Modificar `FORM_FIELDS` actualiza automáticamente la interfaz móvil, el esquema estricto de OpenAI y la exportación CSV/JSON.

## Configuración Rápida

1. Abre `.env.local` y coloca tu clave de OpenAI:
   ```env
   OPENAI_API_KEY=sk-proj-...
   ```
2. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```
3. Abre `http://localhost:3000`.

## Cómo probar en un celular real

Por políticas de seguridad de iOS y Android, `navigator.mediaDevices.getUserMedia` (micrófono en vivo en la web) **exige HTTPS** cuando no estás en `localhost`. Tienes 3 opciones:

- **Opción A (Recomendada para producción)**: Desplegar en **Vercel** (incluye HTTPS automático) configurando la variable de entorno `OPENAI_API_KEY`.
- **Opción B (Túnel HTTPS local instantáneo)**: Con `npm run dev` corriendo, ejecuta un túnel HTTPS temporal como Cloudflare Tunnel (`npx cloudflared tunnel --url http://localhost:3000`) o `ngrok http 3000` y abre la URL `https://...` en tu celular.
- **Opción C (Red Wi-Fi local sin HTTPS)**: Si abres `http://TU_IP_LOCAL:3000`, puedes usar el botón de **adjuntar/grabar audio nativo** (ícono de subida junto al botón principal), el cual abre la grabadora del sistema operativo sin requerir HTTPS.
