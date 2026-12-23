import {
  TranslatedFamilies,
  translatedFamiliesMetadata,
} from "@/components/translated/translated-families";

export const dynamic = "force-dynamic";

export const metadata = translatedFamiliesMetadata("en");

export default function Page() {
  return <TranslatedFamilies locale="en" />;
}
