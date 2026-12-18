import 'dotenv/config';
import app from './app.js';
import { connectDatabase } from './config/db.js';

const port = process.env.PORT || 5000;

try {
  await connectDatabase(process.env.MONGODB_URI);
  app.listen(port, () => console.log(`ShipSafe API is running on port ${port}`));
} catch (error) {
  console.error(`Could not start: ${error.message}`);
  process.exit(1);
}
