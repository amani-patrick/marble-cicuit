import { ReplayHighlight } from '@/components/race/ReplayHighlight';

interface ReplayPageProps {
  params: { id: string };
}

export default function ReplayPage({ params }: ReplayPageProps) {
  return <ReplayHighlight raceId={params.id} vertical />;
}
