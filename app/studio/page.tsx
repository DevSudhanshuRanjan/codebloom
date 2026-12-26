import Studio from "@/components/studio";
import { pageMetadata, studio } from "@/lib/site";
import "@fontsource-variable/jetbrains-mono/wght-italic.css";
import "@fontsource-variable/fira-code";
import "@fontsource/ibm-plex-mono/500.css";

export const metadata = pageMetadata(studio);

export default function StudioPage() {
  return <Studio />;
}
