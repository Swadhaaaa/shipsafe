// Runs the API on a temporary in-memory MongoDB with sample data.
// No database setup is needed, and everything is erased when it stops.
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from './app.js';
import { connectDatabase } from './config/db.js';
import { insertSampleData } from './sampleData.js';

const port = process.env.PORT || 5000;
const database = await MongoMemoryServer.create();
await connectDatabase(database.getUri('shipsafe'));
await insertSampleData();
app.listen(port, () => console.log(`ShipSafe demo API is running on port ${port}`));
