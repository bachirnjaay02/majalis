import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { requireXamXamAdmin } from "@/lib/xamxam/auth";

const allowedContentTypes = [
  "audio/mpeg",
  "audio/ogg",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as HandleUploadBody;
    const response = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        await requireXamXamAdmin();
        if (!/^xamxam\/audio\/track\.(mp3|ogg|wav)$/.test(pathname)) {
          throw new Error("Chemin de téléversement invalide.");
        }

        return {
          allowedContentTypes,
          maximumSizeInBytes: 10 * 1024 * 1024, // 10 Mo max pour l'audio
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
            : "Le téléversement du fichier audio a échoué.",
      },
      { status: 400 }
    );
  }
}