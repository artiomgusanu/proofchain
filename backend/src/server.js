import { assertRequiredEnv } from './lib/env.js';
import { app } from './app.js';

assertRequiredEnv();

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => console.log(`API disponível em http://localhost:${port}`));
