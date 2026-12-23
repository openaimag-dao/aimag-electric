import { TranslatedHome, translatedHomeMetadata } from "@/components/translated/translated-home";

export const dynamic = "force-dynamic";

export const metadata = translatedHomeMetadata("kk");

export default function Page() {
  return <TranslatedHome locale="kk" />;
}
