import { getPlatformCapabilities } from "@/lib/platforms/adapters";
import { CreatePostForm } from "./CreatePostForm";

export default async function CreatePostPage() {
  const capabilities = await getPlatformCapabilities();

  return (
    <>
      <section className="page-header">
        <div>
          <h1>New Post Batch</h1>
          <p>Upload one Short-Form Video, write one Title/Caption, choose ready platforms, and publish now.</p>
        </div>
      </section>
      <CreatePostForm capabilities={capabilities} />
    </>
  );
}
