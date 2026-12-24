import { Suspense } from "react";
import PublicTreePage from "@/app/__components/PublicTreePage";

async function PublicTreeContent({ params }) {
  const { slug } = await params;
  return <PublicTreePage slug={slug} />;
}

export default function PublicTree({ params }) {
  return (
    <Suspense
      fallback={
        <main className="tree-loading" role="status">
          Preparing a little holiday magic…
        </main>
      }
    >
      <PublicTreeContent params={params} />
    </Suspense>
  );
}
