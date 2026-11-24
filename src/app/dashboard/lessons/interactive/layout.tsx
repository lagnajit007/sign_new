// The page is a client component, so its tab title lives here (the root layout adds " · Sanjog").
// Absolute: the root " · Sanjog" template does not reach through the nested Lessons layout.
export const metadata = { title: { absolute: "Practice · Sanjog" } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
