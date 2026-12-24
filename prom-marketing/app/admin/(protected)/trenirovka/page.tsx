import { TrainingDashboard } from "@/components/admin/trenirovka/TrainingDashboard";
import { getTrainingDashboard } from "@/lib/trening/repository";
import { Pazi } from "@/components/admin/predpazitel/Pazi";
import { TrenirovkaGrafiki } from "@/components/admin/viz-ekip/TrenirovkaGrafiki";

export const dynamic = "force-dynamic";

export default async function TrainingPage() {
  const data = await getTrainingDashboard();
  // При грешка от базата числата са нули — тогава графики няма.
  const grafiki = data.error ? null : <Pazi chast="Тренировките в графики">{() => <TrenirovkaGrafiki topics={data.topics} history={data.history} />}</Pazi>;
  return <TrainingDashboard data={data} grafiki={grafiki} />;
}
