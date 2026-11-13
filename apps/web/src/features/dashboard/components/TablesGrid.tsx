import { TopAtivosTable } from './TopAtivosTable';
import { TopSubativosTable } from './TopSubativosTable';

export function TablesGrid() {
  return (
    <div className="@container mb-4">
      <div className="grid items-start gap-4 @4xl:grid-cols-2">
        <TopAtivosTable />
        <TopSubativosTable />
      </div>
    </div>
  );
}