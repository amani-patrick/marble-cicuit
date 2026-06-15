'use client';

import { useParams } from 'next/navigation';
import { RaceBroadcast } from '@/components/race/RaceBroadcast';

export default function RaceViewerPage() {
  const params = useParams();
  const raceId = params.id as string;
  return <RaceBroadcast raceId={raceId} />;
}
