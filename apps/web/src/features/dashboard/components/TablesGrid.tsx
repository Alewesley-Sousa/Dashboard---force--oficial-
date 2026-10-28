import { TopAtivosTable } from './TopAtivosTable';
import { TopSubativosTable } from './TopSubativosTable';

export function TablesGrid() {
  return (
    <div className="mb-4 grid items-start gap-4 lg:grid-cols-2">
      <TopAtivosTable />
      <TopSubativosTable />
    </div>
  );
}