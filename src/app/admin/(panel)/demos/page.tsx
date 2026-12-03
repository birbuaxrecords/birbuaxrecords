import { Suspense } from "react";
import { ListSkeleton, PageHeader } from "@/components/admin/parts";
import {
  SubmissionsView,
  type SearchParams,
} from "@/components/admin/SubmissionsView";

export const metadata = { title: "Demos" };

export default function DemosPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <>
      <PageHeader
        title="Demos"
        description="Tracks artists have sent in. Open the demo to listen, then mark it reviewed or archive it."
      />
      <Suspense fallback={<ListSkeleton />}>
        <SubmissionsView kind="demo" searchParams={searchParams} />
      </Suspense>
    </>
  );
}
