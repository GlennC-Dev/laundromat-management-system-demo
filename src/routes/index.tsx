import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Laundromat Management System Demo | Home" },
      {
        name: "description",
        content: "A blank starter page for the Laundromat Management System Demo.",
      },
      { property: "og:title", content: "Laundromat Management System Demo | Home" },
      {
        property: "og:description",
        content: "A blank starter page for the Laundromat Management System Demo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <main className="min-h-screen bg-background" />;
}
