import { useState } from "react";
import Sidebar from "./components/Sidebar";
import DataTable from "./components/DataTable";

function App() {
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  const [openedModel, setOpenedModel] = useState<string | null>(null);

  return (
    <div className="flex h-screen">
      <Sidebar
        onSelect={setSelectedModel}
        onOpenData={(model) => {
          setOpenedModel(model);
        }}
      />

      <div className="flex-1 bg-slate-100 p-8">
        {openedModel ? (
          <DataTable modelName={openedModel} />
        ) : selectedModel ? (
          <h2 className="text-2xl font-semibold">
            Selected model: {selectedModel}
          </h2>
        ) : (
          <h2 className="text-2xl text-slate-400">
            Select a model
          </h2>
        )}
      </div>
    </div>
  );
}

export default App;