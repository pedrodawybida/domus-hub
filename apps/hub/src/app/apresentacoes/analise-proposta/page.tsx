import { requireDocumentEditor } from "@/lib/hub-access";
import ProposalEditor from "./ProposalEditor";

export default async function Page() {
  await requireDocumentEditor();
  return <ProposalEditor />;
}
