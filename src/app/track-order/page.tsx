import type { Metadata } from "next";
import { TrackOrderForm } from "@/components/storefront/track-order-form";
export const metadata: Metadata = { title: "Track Order" };
export default function Page() { return <TrackOrderForm />; }
