import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { requireXamXamAdmin } from "@/lib/xamxam/auth";

const allowedContentTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as HandleUploadBody;
    const response = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        await requireXamXamAdmin();
        if (!/^xamxam\/events\/event-image\.(jpg|png|webp|avif)$/.test(pathname)) {
          throw new Error("Chemin de téléversement invalide.");
        }

        return {
          allowedContentTypes,
          maximumSizeInBytes: 5 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
    });

    return NextResponse.json(response);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Le téléversement de l’image a échoué.",
      },
      { status: 400 }
    );
  }
}
