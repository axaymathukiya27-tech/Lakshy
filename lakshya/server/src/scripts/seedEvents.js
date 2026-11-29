import 'dotenv/config';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB from '../config/db.js';
import Event from '../models/eventSchema.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Path to events.json
const EVENTS_JSON_PATH = path.resolve(__dirname, '../config/events.json');

/**
 * Parses date strings like "18–19 April 2026" or "18 April 2026"
 * Returns the start date of the range as a Date object.
 */
const parseEventDate = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return null;

  try {
    // Try standard parsing first
    const directDate = new Date(dateStr);
    if (!isNaN(directDate.getTime())) return directDate;

    // Handle ranges like "18–19 April 2026"
    // Match the first number followed by some separator, then the month and year
    // Note: The dash could be an en-dash (–) or a hyphen (-)
    const rangeMatch = dateStr.match(/(\d+)[^\w\s]*\d*\s+([a-zA-Z]+)\s+(\d{4})/);
    if (rangeMatch) {
      const day = rangeMatch[1];
      const month = rangeMatch[2];
      const year = rangeMatch[3];
      const normalizedDate = new Date(`${day} ${month} ${year}`);
      if (!isNaN(normalizedDate.getTime())) return normalizedDate;
    }

    // Fallback: try to find anything that looks like a date component
    const simpleMatch = dateStr.match(/(\d+)\s+([a-zA-Z]+)\s+(\d{4})/);
    if (simpleMatch) {
      const normalizedDate = new Date(`${simpleMatch[1]} ${simpleMatch[2]} ${simpleMatch[3]}`);
      if (!isNaN(normalizedDate.getTime())) return normalizedDate;
    }

    return null;
  } catch (err) {
    console.error(`⚠️ Failed to parse date: "${dateStr}"`, err.message);
    return null;
  }
};

const transformEvent = (event) => {
  return {
    _id: new mongoose.Types.ObjectId(event._id),
    title: event.title,
    slug: event.slug, // Will keep if exists, schema pre-save handles if missing
    description: event.description,
    category: event.category,
    eventType: event.eventType || 'solo',
    capacity: event.capacity || 100,
    registrationFee: event.registrationFee || 0,
    isPaid: event.isPaid || false,
    teamSizeMin: event.teamSizeMin || 1,
    teamSizeMax: event.teamSizeMax || 1,
    registrationDeadline: event.registrationDeadline ? new Date(event.registrationDeadline) : null,
    isRegistrationOpen: event.isRegistrationOpen ?? true,
    venue: event.venue || '',
    eventDate: parseEventDate(event.date),
    coordinators: [], // As per request, map later
    banner: event.banner || null,
  };
};

const seedEvents = async () => {
  try {
    console.log("🚀 Starting event seeding process...");

    // 1. Connect to DB
    await connectDB();
    console.log("✅ MongoDB Connected");

    // 2. Read JSON
    const rawData = fs.readFileSync(EVENTS_JSON_PATH, 'utf-8');
    const eventsData = JSON.parse(rawData);

    if (!Array.isArray(eventsData)) {
      throw new Error("Invalid events.json format: Expected an array.");
    }

    const formattedEvents = eventsData.map(transformEvent);
    console.log(`📦 Prepared ${formattedEvents.length} events for insertion`);

    // 3. Perform Safe Upsert (Sync JSON -> DB)
    const bulkOps = formattedEvents.map((ev) => ({
      updateOne: {
        filter: { _id: ev._id },
        update: { $set: ev },
        upsert: true,
      },
    }));

    const result = await Event.bulkWrite(bulkOps, { ordered: false });
    console.log(`✨ Sync Complete!`);
    console.log(`   - Inserted / Created: ${result.upsertedCount}`);
    console.log(`   - Matched: ${result.matchedCount}`);
    console.log(`   - Modified: ${result.modifiedCount}`);

    console.log("\n✅ Seeding Complete!");
    process.exit(0);
  } catch (error) {
    console.error("\n❌ Error seeding events:", error);
    process.exit(1);
  }
};

// Start the seed
seedEvents();
