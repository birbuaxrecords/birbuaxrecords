import { Suspense } from "react";
import { ListSkeleton, PageHeader } from "@/components/admin/parts";
import {
  SubmissionsView,
  type SearchParams,
} from "@/components/admin/SubmissionsView";

export const metadata = { title: "Messages" };

export default function MessagesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <>
      <PageHeader
        title="Messages"
        description="Notes sent through the contact page. Reply by email from the message."
      />
      <Suspense fallback={<ListSkeleton />}>
        <SubmissionsView kind="contact" searchParams={searchParams} />
      </Suspense>
    </>
  );
}
