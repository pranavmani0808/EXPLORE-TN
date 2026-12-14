import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Navigation } from "lucide-react";
import { AppShell } from "@/components/site/app-shell";
import { SafeImage } from "@/components/ui/safe-image";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase-client";

// A trip plan that staff built for a client in the admin portal. Anyone with the link can read it.
export const Route = createFileRoute("/trip/$id")({
  head: () => ({
    meta: [
      { title: "Your trip plan — ExploreTN" },
      { name: "description", content: "A day by day trip plan made for you by ExploreTN." },
      { property: "og:title", content: "Your trip plan — ExploreTN" },
      { property: "og:description", content: "A day by day trip plan made for you by ExploreTN." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ClientTripPage,
});

type TripPlace = {
  name: string;
  description?: string;
  latitude: number;
  longitude: number;
  image_url?: string;
};
type ClientTrip = {
  title: string;
  client_name: string | null;
  note: string | null;
  days: { places: TripPlace[] }[];
};

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function ClientTripPage() {
  const { id } = Route.useParams();
  const trip = useQuery({
    queryKey: ["client-trip", id],
    queryFn: async () => {
      if (!UUID.test(id)) return null;
      const { data, error } = await supabase.rpc("get_client_trip", { trip_id: id });
      if (error) throw error;
      return data as ClientTrip | null;
    },
  });

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
        {trip.isPending ? (
          <p role="status" className="py-16 text-center text-slate-500">
            Loading your trip...
          </p>
        ) : trip.isError ? (
          <div role="alert" className="py-16 text-center text-slate-600">
            <p>Your trip could not be loaded.</p>
            <Button variant="outline" className="mt-4 rounded-full" onClick={() => trip.refetch()}>
              Try again
            </Button>
          </div>
        ) : !trip.data ? (
          <div className="py-16 text-center text-slate-600">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              This trip plan is not available
            </h1>
            <p className="mt-2">
              The link may be incomplete, or the plan was removed. Ask the person who sent it for a
              new link.
            </p>
            <Link
              to="/places"
              className="mt-4 inline-block font-semibold text-sky-700 hover:underline"
            >
              Explore places
            </Link>
          </div>
        ) : (
          <>
            {trip.data.client_name && (
              <p className="font-semibold text-sky-700">Prepared for {trip.data.client_name}</p>
            )}
            <h1 className="mt-2 font-display text-3xl font-black tracking-tight text-slate-900 sm:text-5xl">
              {trip.data.title}
            </h1>
            {trip.data.note && (
              <p className="mt-4 whitespace-pre-line text-slate-600">{trip.data.note}</p>
            )}
            {trip.data.days.map((day, i) => (
              <section key={i} aria-labelledby={`day-${i + 1}`} className="pt-10">
                <h2 id={`day-${i + 1}`} className="font-display text-2xl font-bold text-slate-900">
                  Day {i + 1}
                </h2>
                <ol className="mt-4 space-y-4">
                  {day.places.map((p, n) => (
                    <li
                      key={n}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:flex"
                    >
                      <SafeImage
                        src={p.image_url}
                        alt={p.name}
                        className="h-44 w-full shrink-0 object-cover sm:h-auto sm:w-56"
                      />
                      <div className="p-4">
                        <h3 className="font-bold text-slate-900">
                          {n + 1}. {p.name}
                        </h3>
                        <p className="mt-1 text-sm text-slate-600">{p.description}</p>
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Directions to ${p.name}`}
                          className="mt-3 flex w-fit items-center gap-1.5 text-sm font-semibold text-sky-700 hover:underline"
                        >
                          <Navigation className="size-4" aria-hidden /> Directions
                        </a>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </>
        )}
      </div>
    </AppShell>
  );
}
