import { createApp } from '../dist/main.js';

let serverPromise;

async function getServer() {
  if (!serverPromise) {
    serverPromise = createApp().then(async (app) => {
      await app.init();
      return app.getHttpAdapter().getInstance();
    });
  }
  return serverPromise;
}

export default async function handler(req, res) {
  let server;
  try {
    server = await getServer();
  } catch (error) {
    serverPromise = undefined;
    console.error('Vercel NestJS bootstrap error:', error);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        statusCode: 500,
        message: 'Internal server error during app initialization',
      }),
    );
    return;
  }

  await new Promise((resolve) => {
    const done = () => {
      res.off('finish', done);
      res.off('close', done);
      resolve();
    };
    res.once('finish', done);
    res.once('close', done);
    server(req, res);
  });
}