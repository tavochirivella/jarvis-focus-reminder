---
title: Jarvis Focus Reminder
status: activo
tipo: runtime
rol_documental: entrypoint
---

# Jarvis Focus Reminder

MVP web sin IA para repetir por voz una frase o tarea durante una cuenta regresiva. Usa Vite, React, TypeScript y la Web Speech API nativa del navegador.

## URL publica

https://jarvis-focus-reminder.netlify.app

## Uso local

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

La salida queda en `dist/`.

## Deploy en Netlify desde GitHub

1. Sube este proyecto a un repositorio de GitHub.
2. En Netlify, crea un nuevo sitio con "Import from Git".
3. Selecciona el repositorio.
4. Netlify detectara `netlify.toml`.
5. Verifica estos settings:
   - Build command: `npm run build`
   - Publish directory: `dist`
6. Deploy.

## Netlify

`netlify.toml`:

```toml
[build]
  command = "npm run build"
  publish = "dist"
```

## Notas tecnicas

- No usa backend.
- No usa base de datos.
- No usa login.
- No usa APIs externas.
- La voz usa `window.speechSynthesis` y `SpeechSynthesisUtterance`.
- Antes de cada lectura se llama `speechSynthesis.cancel()` para evitar voces superpuestas.
- Los timers se limpian al pausar, detener y desmontar el componente.
- Los hooks de cierre de Jarvis no usan esta Web Speech API; usan voz local de Windows desde `Sistemas/apps/jarvis-asistente/hooks/speak.py`.
