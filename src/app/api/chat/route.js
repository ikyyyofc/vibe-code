import { NextResponse } from 'next/server';
import { gemini } from '@/lib/gemini';

export async function POST(req) {
  try {
    const { messages, fileBase64 } = await req.json();

    let fileBuffer = null;
    if (fileBase64) {
      // Convert base64 string balik ke Buffer buat diproses logic lu
      fileBuffer = Buffer.from(fileBase64.split(',')[1], 'base64');
    }

    const reply = await gemini(messages, fileBuffer);

    return NextResponse.json({ reply });
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}