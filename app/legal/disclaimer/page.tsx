import { permanentRedirect } from "next/navigation";
import { paths } from "@/lib/paths";

export default function Page() {
  permanentRedirect(paths.resources);
}
