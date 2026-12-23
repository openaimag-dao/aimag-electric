import {
  TranslatedFamilies,
  translatedFamiliesMetadata,
} from "@/components/translated/translated-families";

export const dynamic = "force-dynamic";

export const metadata = translatedFamiliesMetadata("kk");

export default function Page() {
  return <TranslatedFamilies locale="kk" />;
}
