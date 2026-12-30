import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateId, readDb, withDbTransaction } from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";

const reviewSchema = z.object({
  movieId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  title: z.string().min(2).max(120),
  comment: z.string().min(5).max(800),
});

export async function GET(req: NextRequest) {
  const movieId = req.nextUrl.searchParams.get("movieId");
  const all = req.nextUrl.searchParams.get("all") === "1";
  const db = readDb();
  const reviews = db.reviews.filter(
    (r) => (all || r.isApproved) && (!movieId || r.movieId === movieId)
  );
  return NextResponse.json({ reviews });
}

export async function POST(req: NextRequest) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in to leave a review." }, { status: 401 });

  const body = await req.json();
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid review fields." }, { status: 400 });

  const result = await withDbTransaction((db) => {
    const existing = db.reviews.find(
      (r) => r.movieId === parsed.data.movieId && r.userId === user.id
    );
    if (existing) {
      return { status: 409, error: "You have already reviewed this movie. Edit your existing review instead." };
    }
    const verified = db.bookings.some(
      (b) =>
        b.movieId === parsed.data.movieId &&
        b.bookingStatus === "confirmed" &&
        (b.userId === user.id || b.customerEmail.toLowerCase() === user.email.toLowerCase())
    );
    const review = {
      id: generateId("rev"),
      movieId: parsed.data.movieId,
      userId: user.id,
      userName: user.fullName,
      rating: parsed.data.rating,
      title: parsed.data.title.trim(),
      comment: parsed.data.comment.trim(),
      isApproved: true,
      isVerifiedBooking: verified,
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    return { status: 201, review };
  });

  if (result.status !== 201) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ review: result.review }, { status: 201 });
}
