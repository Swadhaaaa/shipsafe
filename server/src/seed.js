// Adds sample projects to the database in .env. It never deletes anything.
import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import Project from './models/Project.js';
import { insertSampleData } from './sampleData.js';

try {
  await connectDatabase(process.env.MONGODB_URI);
  if (await Project.exists({})) {
    console.log('The database already has projects, so no sample data was added.');
  } else {
    await insertSampleData();
    console.log('Sample projects added.');
  }
} catch (error) {
  console.error(`Could not add sample data: ${error.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
