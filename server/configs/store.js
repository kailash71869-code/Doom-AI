import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sql from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', '.data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

const SEED_CREATIONS = [
  {
    id: 1,
    user_id: 'demo_seed_1',
    prompt: 'Futuristic neon cyberpunk city at night in rain, 8k',
    content: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&auto=format&fit=crop',
    type: 'image',
    publish: true,
    likes: [],
    created_at: new Date().toISOString(),
  },
  {
    id: 2,
    user_id: 'demo_seed_2',
    prompt: 'Serene Japanese garden with cherry blossoms in Ghibli style',
    content: 'https://images.unsplash.com/photo-1522383225653-ed111181a951?w=800&auto=format&fit=crop',
    type: 'image',
    publish: true,
    likes: [],
    created_at: new Date().toISOString(),
  },
  {
    id: 3,
    user_id: 'demo_seed_3',
    prompt: 'Astronaut floating above glowing Earth in Fantasy style',
    content: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=800&auto=format&fit=crop',
    type: 'image',
    publish: true,
    likes: [],
    created_at: new Date().toISOString(),
  },
];

const isDbConnectionError = (error) => {
  const msg = String(error?.message || '').toLowerCase();
  return (
    msg.includes('fetch failed') ||
    msg.includes('error connecting to database') ||
    msg.includes('enotfound') ||
    msg.includes('econnrefused') ||
    msg.includes('etimedout')
  );
};

const readLocalStore = () => {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(STORE_FILE)) {
      const initial = { nextId: 4, creations: SEED_CREATIONS, feedback: [] };
      fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2));
      return initial;
    }
    return JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
  } catch {
    return { nextId: 4, creations: [...SEED_CREATIONS], feedback: [] };
  }
};

const writeLocalStore = (data) => {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2));
  } catch {
    // Ignore local persistence write errors
  }
};

export const insertCreation = async ({ userId, prompt, content, type, publish = false }) => {
  try {
    await sql`INSERT INTO creations(user_id, prompt, content, type, publish)
      VALUES (${userId}, ${prompt}, ${content}, ${type}, ${Boolean(publish)})`;
  } catch (error) {
    if (!isDbConnectionError(error)) throw error;
    const store = readLocalStore();
    const record = {
      id: store.nextId++,
      user_id: userId,
      prompt,
      content,
      type,
      publish: Boolean(publish),
      likes: [],
      created_at: new Date().toISOString(),
    };
    store.creations.unshift(record);
    writeLocalStore(store);
  }
};

export const getUserCreationsList = async (userId) => {
  try {
    return await sql`SELECT * FROM creations WHERE user_id = ${userId} ORDER BY created_at DESC`;
  } catch (error) {
    if (!isDbConnectionError(error)) throw error;
    const store = readLocalStore();
    return store.creations
      .filter((c) => c.user_id === userId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }
};

export const getPublishedCreationsList = async () => {
  try {
    return await sql`SELECT * FROM creations WHERE publish=true ORDER BY created_at DESC`;
  } catch (error) {
    if (!isDbConnectionError(error)) throw error;
    const store = readLocalStore();
    return store.creations
      .filter((c) => c.publish === true)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }
};

export const toggleCreationLike = async (id, userId) => {
  try {
    const [creation] = await sql`SELECT * FROM creations WHERE id=${id}`;
    if (!creation) return { found: false };

    const currentLikes = creation.likes || [];
    const userIdStr = userId.toString();
    const alreadyLiked = currentLikes.includes(userIdStr);
    const updatedLike = alreadyLiked
      ? currentLikes.filter((u) => u !== userIdStr)
      : [...currentLikes, userIdStr];
    const message = alreadyLiked ? 'Creation Unliked' : 'Creation Liked';

    const formattedArray = `{${updatedLike.join(',')}}`;
    await sql`UPDATE creations SET likes = ${formattedArray}::text[] WHERE id= ${id}`;
    return { found: true, message, ownerId: creation.user_id };
  } catch (error) {
    if (!isDbConnectionError(error)) throw error;
    const store = readLocalStore();
    const creation = store.creations.find((c) => String(c.id) === String(id));
    if (!creation) return { found: false };

    const currentLikes = creation.likes || [];
    const userIdStr = userId.toString();
    const alreadyLiked = currentLikes.includes(userIdStr);
    creation.likes = alreadyLiked
      ? currentLikes.filter((u) => u !== userIdStr)
      : [...currentLikes, userIdStr];
    writeLocalStore(store);
    return {
      found: true,
      message: alreadyLiked ? 'Creation Unliked' : 'Creation Liked',
      ownerId: creation.user_id,
    };
  }
};

export const insertFeedback = async (email, message) => {
  try {
    await sql`INSERT INTO feedback_messages(email, message) VALUES (${email}, ${message})`;
  } catch (error) {
    if (!isDbConnectionError(error)) throw error;
    const store = readLocalStore();
    store.feedback.push({ email, message, created_at: new Date().toISOString() });
    writeLocalStore(store);
  }
};
