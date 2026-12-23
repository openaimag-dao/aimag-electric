import {
  TranslatedPageView,
  translatedPageMetadata,
  type TranslatedPageProps,
} from "@/components/translated/translated-page";

export const dynamic = "force-dynamic";

export const generateMetadata = ({ params }: TranslatedPageProps) =>
  translatedPageMetadata("kk", params);

export default function Page({ params }: TranslatedPageProps) {
  return <TranslatedPageView locale="kk" params={params} />;
}
