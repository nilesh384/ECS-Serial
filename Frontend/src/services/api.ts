const API_BASE = process.env.EXPO_PUBLIC_API || 'https://melba-ahistorical-alexa.ngrok-free.dev';

async function checkRes(res: Response) {
  if (res.ok) return res;
  let body = '';
  try { body = await res.text(); } catch (e) { body = '<unreadable body>'; }
  const msg = `HTTP ${res.status} ${res.statusText}: ${body}`;
  throw new Error(msg);
}

export async function listNotes() {
  try {
    const res = await fetch(`${API_BASE}/api/notes`);
    await checkRes(res);
    const data = await res.json();
    return data.notes || [];
  } catch (err: any) {
    console.error('listNotes error', err);
    throw err;
  }
}

export async function getNote(id: string) {
  try {
    const res = await fetch(`${API_BASE}/api/notes/${id}`);
    await checkRes(res);
    return res.json();
  } catch (err: any) {
    console.error('getNote error', id, err);
    throw err;
  }
}

export async function createNote(title = '', description = '') {
  try {
    const res = await fetch(`${API_BASE}/api/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, description }),
    });
    await checkRes(res);
    return res.json();
  } catch (err: any) {
    console.error('createNote error', err);
    throw err;
  }
}

export async function updateNote(id: string, payload: any) {
  try {
    const res = await fetch(`${API_BASE}/api/notes/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    await checkRes(res);
    return res.json();
  } catch (err: any) {
    console.error('updateNote error', id, err);
    throw err;
  }
}

export async function deleteNote(id: string) {
  try {
    const res = await fetch(`${API_BASE}/api/notes/${id}`, { method: 'DELETE' });
    await checkRes(res);
    return res.json();
  } catch (err: any) {
    console.error('deleteNote error', id, err);
    throw err;
  }
}

export default { listNotes, getNote, createNote, updateNote, deleteNote };
