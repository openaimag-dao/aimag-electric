import {
  TranslatedPageView,
  translatedPageMetadata,
  type TranslatedPageProps,
} from "@/components/translated/translated-page";

export const dynamic = "force-dynamic";

export const generateMetadata = ({ params }: TranslatedPageProps) =>
  translatedPageMetadata("en", params);

export default function Page({ params }: TranslatedPageProps) {
  return <TranslatedPageView locale="en" params={params} />;
}
