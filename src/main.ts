import { createApp } from './app.ts';
import { listen } from './server.ts';

const { url } = await listen(createApp(), Number(process.env.PORT ?? 3000));
console.log(`orders API listening on ${url}`);
