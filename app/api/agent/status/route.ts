import { NextResponse } from 'next/server';
import type { ServerStatus } from '@/lib/agent-types';

export async function GET() {
  const status: ServerStatus = {
    magpieConfigured: Boolean(process.env.MAGPIE_API_URL?.trim()),
    magpieModel: process.env.MAGPIE_MODEL?.trim() || 'magpie-chat',
    magpieImageModel: process.env.MAGPIE_IMAGE_MODEL?.trim() || 'magpie-vision-gen',
    liveBridgeAvailable: Boolean(process.env.GEMINI_API_KEY?.trim()),
  };
  return NextResponse.json(status);
}
