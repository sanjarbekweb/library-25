import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { uploadCoverImageToR2 } from "@/lib/storage/r2-client";

export async function POST(request: Request) {
  try {
    const { userId, sessionClaims } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized access" },
        { status: 401 }
      );
    }

    const role = sessionClaims?.metadata?.role;
    if (role !== "ASSISTANT" && role !== "ADMIN") {
      return NextResponse.json(
        { success: false, error: "Only assistants or admins can upload images" },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: "No image file provided" },
        { status: 400 }
      );
    }

    // Validate file type
    // Raster formats only: SVG can carry script and would be served from our storage domain.
    const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { success: false, error: "Only image files (JPEG, PNG, WebP) are allowed" },
        { status: 400 }
      );
    }

    // Limit size to 5MB
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { success: false, error: "Image size must not exceed 5MB" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const publicUrl = await uploadCoverImageToR2(
      buffer,
      file.name,
      file.type
    );

    return NextResponse.json({
      success: true,
      url: publicUrl,
    });
  } catch (error) {
    console.error("Cloudflare R2 Upload Error:", error);

    // Do not leak storage/SDK internals to the client.
    return NextResponse.json(
      { success: false, error: "Cover upload failed. Try again, or paste an image URL instead." },
      { status: 500 }
    );
  }
}
