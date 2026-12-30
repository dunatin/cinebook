import { notFound } from "next/navigation";
import { readDb } from "@/lib/db";
import EventBookClient from "@/components/EventBookClient";

export const dynamic = "force-dynamic";

export default function EventDetailsPage({ params }: { params: { slug: string } }) {
  const db = readDb();
  const event = db.events.find((e) => e.slug === params.slug || e.id === params.slug);
  if (!event) notFound();
  const cityName = db.cities.find((c) => c.id === event.cityId)?.name || "";
  return <EventBookClient event={event} cityName={cityName} />;
}
