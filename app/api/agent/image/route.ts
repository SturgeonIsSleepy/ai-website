import { NextRequest, NextResponse } from 'next/server';
import { matchCuratedArtwork } from '@/lib/agent-tools';
import type { AspectRatio, GeneratedArtwork, ImageStyle, RuntimeMode } from '@/lib/agent-types';

interface ImageRequestBody {
  prompt: string;
  aspectRatio?: AspectRatio;
  style?: ImageStyle;
  mode?: RuntimeMode;
}

const RATIO_TO_SIZE: Record<AspectRatio, string> = {
  '16:9': '1344x768',
  '4:3': '1152x896',
  '1:1': '1024x1024',
  '3:4': '896x1152',
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ImageRequestBody;
    const prompt = body.prompt?.trim();
    if (!prompt) {
      return NextResponse.json({ error: '请输入画面描述提示词' }, { status: 400 });
    }

    const aspectRatio: AspectRatio = (['16:9', '4:3', '1:1', '3:4'].includes(
      String(body.aspectRatio)
    )
      ? body.aspectRatio
      : '16:9') as AspectRatio;

    const style: ImageStyle = (['写实摄影', '建筑空间', '产品静物', '水墨概念', '几何雕塑'].includes(
      String(body.style)
    )
      ? body.style
      : '建筑空间') as ImageStyle;

    // If user's self-hosted Magpie server is configured and live mode is active, proxy directly
    if (body.mode === 'live' && process.env.MAGPIE_API_URL?.trim()) {
      const baseUrl = process.env.MAGPIE_API_URL.replace(/\/+$/, '');
      const apiKey = process.env.MAGPIE_API_KEY?.trim();
      const model = process.env.MAGPIE_IMAGE_MODEL?.trim() || 'magpie-vision-gen';

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

      const upstream = await fetch(`${baseUrl}/images/generations`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          prompt: `${prompt}, ${style}`,
          size: RATIO_TO_SIZE[aspectRatio],
          n: 1,
        }),
      });

      if (!upstream.ok) {
        const errText = await upstream.text();
        return NextResponse.json(
          { error: `Magpie 图像服务返回 ${upstream.status}: ${errText.slice(0, 200)}` },
          { status: upstream.status }
        );
      }

      const data = await upstream.json();
      const first = data?.data?.[0];
      const imageUrl = first?.url
        ? first.url
        : first?.b64_json
          ? `data:image/png;base64,${first.b64_json}`
          : null;

      if (!imageUrl) {
        return NextResponse.json(
          { error: 'Magpie 图像服务未返回有效图片数据' },
          { status: 502 }
        );
      }

      const artwork: GeneratedArtwork = {
        id: `magpie-img-${Date.now()}`,
        prompt,
        style,
        aspectRatio,
        imageUrl,
        title: prompt.slice(0, 18),
        model,
        seed: Math.floor(Math.random() * 900000) + 100000,
        createdAt: new Date().toISOString(),
        source: 'studio',
      };
      return NextResponse.json({ artwork });
    }

    // Preview studio synthesis using curated high-fidelity artworks
    const artwork = matchCuratedArtwork(prompt, style, aspectRatio);
    artwork.source = 'studio';
    artwork.prompt = prompt;
    artwork.style = style;
    artwork.aspectRatio = aspectRatio;
    artwork.title = prompt.length > 16 ? `${prompt.slice(0, 16)}…` : prompt;

    return NextResponse.json({ artwork });
  } catch (err) {
    const message = err instanceof Error ? err.message : '图像生成失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
